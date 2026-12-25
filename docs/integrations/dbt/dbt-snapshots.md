---
title: dbt Snapshots
sidebar_label: Snapshots
description: How dbt snapshots work on IOMETE, including Iceberg table maintenance, adding or removing columns, and changing hard_deletes.
last_update:
  date: 12/25/2026
  author: Abhishek Pathania
---

# DBT Snapshots

A dbt snapshot keeps a history of how the rows of a table change. Each time you run `dbt snapshot`, dbt compares the source with the snapshot table and adds a new version of every row that changed.

This page covers what is specific to IOMETE. For strategies and settings, see [Snapshots](https://docs.getdbt.com/docs/build/snapshots) in the dbt docs.

On IOMETE, snapshot tables are always Iceberg tables. Iceberg also uses the word *snapshot*, for the state of a table after each write. This page calls those **table snapshots**.

## Limiting Table Snapshots and Metadata Files

Every `dbt snapshot` run merges its changes into the snapshot table and commits a new table snapshot, even when the source has not changed since the last run. If you schedule a snapshot every few minutes, table snapshots and metadata files therefore build up quickly.

To remove old table snapshots regularly, enable [Table Maintenance](/user-guide/table-maintenance/overview) for your scheduled snapshot tables and keep the **Expire Snapshots** operation on. The row history that dbt keeps in the table is not affected.

Expire Snapshots does not remove old `metadata.json` files. To limit those files, set the following Iceberg properties through the `tblproperties` config. Replace the names in this example with your own snapshot, columns, and source:

```sql title="snapshots/orders_snapshot.sql"
{% snapshot orders_snapshot %}

{{ config(
    unique_key='order_id',
    strategy='timestamp',
    updated_at='updated_at',
    tblproperties={
      'write.metadata.delete-after-commit.enabled': 'true',
      'write.metadata.previous-versions-max': '100'
    }
) }}

select * from {{ source('shop', 'orders') }}

{% endsnapshot %}
```

dbt applies this config when it creates the snapshot table. If the table already exists, set the properties once with `ALTER TABLE`:

```sql
ALTER TABLE my_schema.orders_snapshot SET TBLPROPERTIES (
  'write.metadata.delete-after-commit.enabled' = 'true',
  'write.metadata.previous-versions-max' = '100'
);
```

## Adding or Removing a Column

dbt updates the snapshot table when the columns of your snapshot query change:

| Change to the query | What happens to the table | What to check |
| --- | --- | --- |
| Remove a column | The table keeps the column and its history. New rows get `NULL` in it. | If `check_cols` lists the column, remove it there as well. Otherwise, the run fails. |
| Add a column | dbt adds the column to the table. | If the snapshot uses the `check` strategy and compares the new column, every row gets a new version on the next run. That run can fail if the snapshot also sets `updated_at` and its values have not changed since the last run. |
| Change only the case of a column name | By default, no column is added. | See [Column Name Case Sensitivity](./dbt-configuration-reference.md#column-name-case-sensitivity). |

## Changing the `hard_deletes` Setting

If you change `hard_deletes` from `new_record` to another value and use a custom `dbt_is_deleted` name, keep that name in `snapshot_meta_column_names`. Without it, dbt can miss deletions if you later change the setting back.

## Overlapping Runs of the Same Snapshot

Schedule runs of the same snapshot so that one finishes before the next starts, because overlapping runs can fail or replace each other's table. If two runs do overlap, the outcome depends on whether the snapshot table exists:

- **The table exists**: Neither run picks up the other's staged changes, but one may fail with an Iceberg commit conflict. In this case, rerun the failed snapshot.
- **The table does not exist yet**: Both runs can create it. One run's table then replaces the other's, and both can report success.

Overlapping runs can also silently merge each other's data in dbt-iomete versions before 1.12.1, or if the compute cluster sets `spark.sql.hive.thriftServer.singleSession` to `true`.
