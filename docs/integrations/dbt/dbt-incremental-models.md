---
title: "dbt Incremental Models: How They Work and When to Use Them"
title_meta: "dbt Incremental Models: How They Work and When to Use Them"
sidebar_label: Incremental Models
description: "What dbt incremental models are, how is_incremental() and unique_key work, and how to choose a strategy, with examples on Apache Spark and Iceberg."
last_update:
  date: 12/25/2026
  author: Abhishek Pathania
---


Incremental models skip reprocessing your entire source dataset on every run, which can be the difference between a transformation that finishes in seconds and one that drags on for hours. They're built as tables in your data lake. The first run transforms _all rows_ of source data, and on later runs dbt transforms only the rows you filter for, then inserts them into the existing target table.

For runnable examples of every strategy, see [incremental models by example](./dbt-incremental-models-by-examples.md).

Usually you filter for rows created or updated since the last run. That's why your model **gets built incrementally** with each dbt run.

:::tip
An incremental model limits how much data gets transformed on each run, which cuts runtime and lowers compute costs.
:::

## Using Incremental Materializations

Once you know an incremental model is the right fit, the setup is short. Incremental models work like other [materializations](https://docs.getdbt.com/docs/build/materializations) in dbt: define them with a `select` statement and set the materialization in a config block.

```sql title="models/my_model.sql"
{{
    config(
        materialized='incremental'
    )
}}

select ...
```

To use incremental models, you also need to tell dbt:

- How to filter the rows on an incremental run.
- The uniqueness constraint of the model (if any).

### Filtering Rows on an Incremental Run

The filter is what keeps each run cheap, so this is the part that matters most. Wrap the filtering SQL inside the `is_incremental()` macro to tell dbt which rows to transform.

Most of the time you want "new" rows: rows created since the last time dbt ran this model. The cleanest way to find that cutoff is to check the most recent timestamp already in your target table, and dbt makes that easy with the [\{\{ this }}](https://docs.getdbt.com/reference/dbt-jinja-functions/this) variable, which references the target table itself.

Here's a model with a slow column transformation that benefits from incremental builds:

```sql title="models/my_model.sql"
{{
    config(
        materialized='incremental'
    )
}}

select
    *,
    my_slow_function(my_column)

from raw_app_data.events

{% if is_incremental() %}

  -- this filter will only be applied on an incremental run
  where event_time > (select max(event_time) from {{ this }})

{% endif %}
```

:::tip Optimizing Your Incremental Model
For more complex incremental models built on Common Table Expressions (CTEs), the position of the `is_incremental()` macro affects query performance. Place it where it prunes data earliest in the pipeline.
:::

### Defining a Uniqueness Constraint (Optional)

If you re-run a model and don't want duplicate rows piling up, you need a `unique_key`. It tells dbt how to recognize an existing record so it can decide whether to update or insert, and each source row maps to a single row in your incremental model. Skip it, and dbt falls back to **append-only behavior**: every row returned by the model gets inserted into the target table, duplicates and all.

This optional parameter accepts a single column or a list of columns that together uniquely identify a row. Set it in the config block at the top of your model.

Pass `unique_key` as a string (a single column name) or as a list of single-quoted column names, for example `['col1', 'col2', …]`.

:::tip
If several columns identify a row, pass them as a list (`unique_key = ['user_id', 'session_number']`) instead of a string expression like `unique_key = 'concat(user_id, session_number)'`. The list form is portable, so dbt can template the columns into the merge statement the right way for your database.
:::

With a `unique_key` set, here's what happens to each row of "new" data your model returns:

- If the same `unique_key` already exists in the target table, dbt updates the existing row with the new values. On IOMETE (Iceberg), this runs through [MERGE INTO](/reference/iceberg-tables/writes#merge-into) syntax.
- If the `unique_key` doesn't exist yet, dbt inserts the entire row, so the behavior is effectively `append-only`.

:::info
`dbt-iomete` supports the following incremental strategies for Iceberg tables:

- `merge` (default) updates matching rows and inserts new rows.
- `append` inserts every row without changing existing rows.
- `delete+insert` replaces rows that match the current result's `unique_key` values and accepts duplicate keys in the source.
- `insert_overwrite` replaces affected partitions, or the whole table when `partition_by` is not set.

For more, see [Incremental models](https://docs.getdbt.com/docs/build/incremental-models) in the dbt docs.
:::

#### `unique_key` Example

Consider a model that calculates daily active users (DAUs) from an event stream. As new source data arrives, you want to recalculate DAUs for the day dbt last ran and every day since. The model looks like this:

```sql
{{
    config(
        materialized='incremental',
        unique_key='date_day'
    )
}}

select
    date_trunc('day', event_at) as date_day,
    count(distinct user_id) as daily_active_users

from raw_app_data.events

{% if is_incremental() %}

  -- this filter will only be applied on an incremental run
  where date_day >= (select max(date_day) from {{ this }})

{% endif %}

group by 1
```

:::note
Without `unique_key`, this model would produce one row per day for every dbt run on that day, leading to duplicates. With `unique_key` set, dbt updates the existing row instead.
:::

## How Do I Rebuild an Incremental Model?

Eventually your model logic will change, and the new transformations no longer match the historical rows already sitting in your target table. When that happens, you need to rebuild the model from scratch.

Use the `--full-refresh` flag to force a complete rebuild. dbt drops the existing target table and rebuilds it for all time:

```bash
dbt run --full-refresh --select my_incremental_model+
```

The trailing `+` rebuilds downstream models too, which is usually what you want.

For full usage details, see the [dbt run](https://docs.getdbt.com/reference/commands/run) documentation.

## Understanding Incremental Models

Before reaching for `incremental` on every model, it helps to know when it's the right tool and how it behaves under the hood. This section covers when to use one, how the `is_incremental()` macro decides what to run, what IOMETE does behind the scenes, and how schema drift is handled.

### When Should I Use an Incremental Model?

Building models as tables makes downstream queries fast, which is why it's often the right default for a data lakehouse. The plain `table` materialization works the same way, but it rebuilds the whole table on every run. That gets expensive when:

- Source tables hold millions or billions of rows.
- Transformations on the source data are slow (think complex regex or UDFs).

In either case, an incremental model can save substantial runtime and compute.

:::tip
Like most things in programming, incremental models trade complexity for performance. They aren't as plug-and-play as `view` or `table`, but on a long-running pipeline the speedup is usually worth it.
:::

### Understanding the is_incremental() Macro

The macro gates your filter logic, so it helps to know exactly when it fires. `is_incremental()` returns `True` when all of these conditions hold:

- The destination table already exists in the database.
- dbt is _not_ running in full-refresh mode.
- The running model is configured with `materialized='incremental'`.

Your model's SQL must stay valid whether `is_incremental()` evaluates to `True` or `False`.

### How Do Incremental Models Work Behind the Scenes?

A quick note on what IOMETE does once dbt hands off the SQL. Incremental models are supported on Iceberg tables, the platform's default table format. If you explicitly set `file_format` to anything other than `iceberg` (for example, `file_format = 'parquet'`), the incremental build won't work.

Iceberg's ACID transaction management runs each write as a single unit of work, so a partial update can't leave the table in a broken state. The `delete+insert` strategy is an exception, because it runs two writes. See [Using `delete+insert`](#using-deleteinsert).

### Overlapping Runs of the Same Model

Schedule runs of the same model so that one finishes before the next starts, because overlapping runs can fail, leave duplicate rows, or replace each other's table.

If two runs of a SQL incremental model do overlap, each one stages its new rows in a temporary view that only its own session can see, so neither run picks up the other's rows. The outcome then depends on what the runs do:

- **Both update the same rows**: One of them may fail with an Iceberg commit conflict. In this case, rerun the failed model.
- **Both insert the same rows** with `append`, `delete+insert`, or `merge` without a `unique_key`: Both can succeed and leave duplicate rows.
- **Both build the table**, on a first run or with `--full-refresh`: One run's table replaces the other's, and both can report success.

:::caution
In the following cases, runs do not keep their staged rows separate. If they overlap, one run can write the other's rows, lose its own, and still report success:

- Python incremental models
- SQL incremental models and snapshots in dbt-iomete versions before 1.12.1
- Compute clusters that set `spark.sql.hive.thriftServer.singleSession` to `true` (the default is `false`), because all connections then share their temporary views
:::

### Python Models

Prefer Python over SQL for the transformation? Incremental models support both. A Python incremental model takes the same config options (`unique_key`, `incremental_strategy`, `on_schema_change`, and so on) and uses `dbt.is_incremental()` to branch its logic.

```python title="models/my_model.py"
def model(dbt, session):
    dbt.config(
        materialized="incremental",
        unique_key="id",
    )
    df = dbt.ref("my_source")
    if dbt.is_incremental():
        max_id = session.sql(f"select max(id) from {dbt.this}").collect()[0][0]
        df = df.filter(df.id > max_id)
    return df
```

### What If the Columns of My Incremental Model Change?

Schema drift is the most common reason teams end up running `--full-refresh` more often than they'd like. The optional `on_schema_change` parameter lets dbt keep going when columns are added or removed, so full refreshes become rarer. By default, a change of case only, such as `amount` to `AMOUNT`, does not count as a column change. See [Column Name Case Sensitivity](./dbt-configuration-reference.md#column-name-case-sensitivity).

Configure `on_schema_change` in one of two places.

#### Option 1. Globally

In `dbt_project.yml`:

```yaml title="dbt_project.yml"
models:
  +on_schema_change: "sync_all_columns"
```

#### Option 2. Per Model

In the model configuration:

```sql title="models/my_model.sql"
{{
    config(
        materialized='incremental',
        unique_key='date_day',
        on_schema_change='fail'
    )
}}
```

The supported values are:

- `ignore`: Default behavior (see below).
- `fail`: Raises an error when source and target schemas diverge.
- `append_new_columns`: Adds new columns to the existing table. It does _not_ remove columns that are absent from the new data, and new rows get `NULL` in them.
- `sync_all_columns`: Adds new columns, drops missing columns together with their data, and changes data types where Iceberg allows it. See [Changing Types and Dropping Columns](#changing-types-and-dropping-columns).

:::info
None of the `on_schema_change` behaviors backfill old records with values for newly added columns. To populate those values, run manual updates or trigger a `--full-refresh`.
:::

:::tip Default Behavior
With `on_schema_change: ignore`, the default, dbt never changes the table's columns:

- **You add a column to the model**: The column does not appear in the target table.
- **You remove or rename a column in the model**: The run fails before it changes any rows, and the error message names the missing columns. This applies to every strategy. In dbt-iomete 1.7.9 through 1.12.0, these runs usually succeeded, with `NULL` written to the missing columns for new rows.

When the model logic changes, run a full-refresh on the incremental model and any downstream models, or choose one of the options below.
:::

#### Removing or Renaming a Column

When an incremental model no longer returns a column that its table has, decide what should happen to that column:

| Goal | Action |
| --- | --- |
| Keep the column, with `NULL` for new rows | Set `on_schema_change='append_new_columns'`. This also adds the model's new columns to the table. |
| Drop the column and its data | Set `on_schema_change='sync_all_columns'`. |
| Rename the column and keep its data | Rename it in the table first with [`ALTER TABLE ... RENAME COLUMN`](../../reference/iceberg-tables/ddl.mdx#alter-table--rename-column), then run the model. |
| Rebuild the table with the new columns | Run the model with `--full-refresh`. Rows that the source no longer has are lost. |

Before you choose, consider the following:

- **Replaced rows**: With `append_new_columns`, rows that `insert_overwrite` or `delete+insert` replaces also lose their previous value in the missing column. If you need those values, keep returning the column from the model.
- **Renamed columns**: dbt cannot tell a renamed column from a removed column and a new one. If you rename a column only in the model and use `sync_all_columns`, dbt drops the old column with its data and adds an empty one.

#### Changing Types and Dropping Columns

With `sync_all_columns`, dbt updates the table to match the model in this order:

1. Changes column types.
2. Adds new columns.
3. Drops removed columns.

Iceberg allows only some type changes, such as `int` to `bigint`, `float` to `double`, or a larger `decimal` precision. It also refuses to drop a column that the table's partitioning, sort order, or identifier fields use. If Iceberg refuses a change, the run fails with Iceberg's error:

| Refused change | State of the table | How to resolve it |
| --- | --- | --- |
| Changing a type, such as `int` to `string` | No columns are added or dropped. On Spark 4, no types change either. On Spark 3.5, type changes made before the refused one stay in place. | To make the change, run the model with `--full-refresh`. To keep the current type, cast the column to that type in the model. |
| Dropping a column that the partitioning, sort order, or identifier fields use | Type changes and new columns are already applied. Every rerun fails the same way. | Keep the column in the model, or first remove it from the table's partitioning, sort order, or identifier fields. |

If your project overrides how column types change, override both `alter_column_type`, which dbt uses for a single change, and `alter_column_types`, which it uses for several changes on Spark 4.

## About incremental_strategy

The strategy decides how new rows land in the target table. IOMETE supports `merge` (the default), `append`, `delete+insert`, and `insert_overwrite`. Set it globally or per model.

### Configuring Incremental Strategy

Set `incremental_strategy` on individual models, or globally for every model in `dbt_project.yml`.

#### Option 1. Globally

In `dbt_project.yml`:

```yaml title="dbt_project.yml"
models:
  +incremental_strategy: "append"
```

#### Option 2. Per Model

In the model configuration:

```sql title="models/my_model.sql"
{{
  config(
    materialized='incremental',
    unique_key='date_day',
    incremental_strategy='merge',
    ...
  )
}}

select ...
```

### Using `delete+insert`

Use `delete+insert` when one run can return several rows with the same `unique_key`. Spark rejects duplicate source keys during a `merge`, but this strategy keeps them. Without a `unique_key`, it behaves like `append`.

```sql
{{
  config(
    materialized='incremental',
    incremental_strategy='delete+insert',
    unique_key='order_id'
  )
}}

select ...
```

:::caution
- The delete and insert are separate statements. If the insert fails after the delete succeeds, rerun the model or perform a full refresh to restore the missing rows.
- `incremental_predicates` limit only the delete rows; every row from the current result is still inserted.
:::

### Using `insert_overwrite`

Use `insert_overwrite` when each run returns the complete contents of every partition it updates. Existing rows in an affected partition are removed even if the current result has no replacement for them. Partitions absent from the result stay unchanged.

```sql
{{
  config(
    materialized='incremental',
    incremental_strategy='insert_overwrite',
    partition_by='days(event_time)'
  )
}}

select ...
```

Without `partition_by`, the current result replaces every row in the target table. The overwrite is one atomic Iceberg operation, and values map to target columns by name. If the current result does not include a column that the table has, the run fails by default. See [Removing or Renaming a Column](#removing-or-renaming-a-column).

### Strategy-Specific Configs

The settings below refine `merge` behavior. `incremental_predicates` also applies to the delete step of `delete+insert`.

#### `merge_update_columns`

With the `merge` strategy and a `unique_key`, dbt overwrites every column on a matched row by default. To narrow that down, pass a list of column names to `merge_update_columns`. dbt then updates _only_ those columns and leaves the rest untouched.

If the model returns none of the listed columns, for example because of a typo, existing rows stay as they are and dbt only inserts new rows.

```sql
{{
  config(
    materialized = 'incremental',
    unique_key = 'id',
    merge_update_columns = ['email', 'ip_address'],
  )
}}

select ...
```

#### `merge_exclude_columns`

The inverse of `merge_update_columns`: list the columns you want to _exclude_ from the update, and dbt updates everything else. You can't use both options on the same model.

```sql
{{
  config(
    materialized = 'incremental',
    unique_key = 'id',
    merge_exclude_columns = ['created_at'],
  )
}}

select ...
```

#### `incremental_predicates`

Scanning every row of a large target table gets expensive fast. `incremental_predicates` is an optional list of predicates that limits the target rows considered by `merge` or deleted by `delete+insert`.

`predicates` is accepted as an alias for `incremental_predicates`, and both behave the same.

```sql
{{
  config(
    materialized = 'incremental',
    unique_key = 'id',
    incremental_predicates = ['DBT_INTERNAL_DEST.updated_at >= dateadd(day, -3, current_date)'],
  )
}}

select ...
```

:::caution
Predicates reference `DBT_INTERNAL_DEST` (the target table alias). A wrong predicate can silently skip rows during the merge, so run `--full-refresh` to recover.
:::
