---
title: "Iceberg INSERT OVERWRITE: Which Partitions Get Replaced"
description: "Why INSERT OVERWRITE on a partitioned Iceberg table can keep duplicates or wipe data, tested in Spark 3.5 and 4.0, and when to use MERGE or DELETE instead."
keywords: [iceberg insert overwrite, dynamic partition overwrite, partitionOverwriteMode, spark insert overwrite iceberg, iceberg duplicates, impala insert overwrite iceberg, dbt insert_overwrite iceberg]
slug: iceberg-insert-overwrite-dynamic-vs-static
authors: aytan
tags2: [Technical, Engineering]
topic: iceberg
format: deep-dive
cover:
  theme: geode
  big: "INSERT OVERWRITE"
  caption: "Which partitions go"
date: 12/07/2026
hide_table_of_contents: false
last_update:
  date: 2026-12-07
  author: Aytan Jalilova
---

import FAQSection from '@site/src/components/FAQSection';

`INSERT OVERWRITE` on a partitioned Apache Iceberg table replaces only some partitions, and which ones depends on the overwrite mode. In dynamic mode, partitions that receive no rows keep their old data, which can leave duplicates behind. In static mode without a `PARTITION` clause, the whole table is replaced, which can delete data you meant to keep.

This post reproduces both cases with real output, explains why they happen, and shows the statements that do what you meant. It is for data engineers who write to Iceberg from Spark, Impala or dbt.

{/* truncate */}

## Two Reports That Look Like Opposite Bugs

Two public reports describe the same statement behaving in opposite ways. In May 2025, a user on Stack Overflow [deduplicated an Iceberg table](https://stackoverflow.com/questions/79637512/impala-insert-overwrite-on-iceberg-table-does-not-remove-duplicates-despite-usin) with `ROW_NUMBER()` and `INSERT OVERWRITE` in Impala, and the duplicates stayed. In November 2026, a dbt-impala issue reported that [`insert_overwrite` replaced the whole table](https://github.com/cloudera/dbt-impala/issues/238). Its author closed it three days later: on Impala 4.5.0 the untouched partitions survived.

Neither is a bug. Both are the overwrite mode doing exactly what it is defined to do.

## The Two Overwrite Modes

The overwrite mode decides which existing partitions an `INSERT OVERWRITE` deletes. Spark sets it with `spark.sql.sources.partitionOverwriteMode`, and the [Spark configuration reference](https://spark.apache.org/docs/latest/configuration.html) gives `STATIC` as the default.

| Mode | What gets replaced | Risk |
|---|---|---|
| Static, no `PARTITION` clause | The whole table | Data loss when you write one batch |
| Static, with `PARTITION (col = value)` | Partitions matching the clause | Clause can only name table columns, not hidden partitions |
| Dynamic | Partitions that receive at least one row | Old rows survive in partitions the query leaves empty |

Impala has no switch. For partitioned Iceberg tables it always does a dynamic overwrite, and it refuses `INSERT OVERWRITE` on tables that use the `bucket` transform, according to the [Impala Iceberg documentation](https://impala.apache.org/docs/build/html/topics/impala_iceberg.html). The [Apache Iceberg Spark write docs](https://iceberg.apache.org/docs/latest/spark-writes/) recommend dynamic mode for Spark, and `MERGE INTO` over both.

## How We Tested

We ran every statement below on open-source Apache Spark 3.5.7 and again on Spark 4.0.1, each with Apache Iceberg 1.10.0 and a local Hadoop catalog. Both versions produced identical results. The tables are identity-partitioned on a date column, as in the two reports.

## Case 1: Deduplication That Keeps the Duplicates

This case rebuilds the Stack Overflow table. Each customer has two rows in two different `created_at` partitions, and we want to keep only the latest row per customer.

```sql
CREATE TABLE lake.db.customer_fact (
  customer_id string, created_at date, modified_at timestamp, status_flag string)
USING iceberg PARTITIONED BY (created_at);

INSERT OVERWRITE lake.db.customer_fact
SELECT customer_id, created_at, modified_at, status_flag FROM (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY modified_at DESC) AS rn
  FROM lake.db.customer_fact) WHERE rn = 1;
```

In dynamic mode, all four rows survive:

```text
+-----------+----------+-------------------+-----------+
|customer_id|created_at|modified_at        |status_flag|
+-----------+----------+-------------------+-----------+
|C1         |2024-01-01|2025-05-18 12:13:58|Active     |
|C1         |2024-01-02|2025-05-05 18:29:23|Active     |
|C2         |2024-02-01|2025-05-21 13:28:20|Inactive   |
|C2         |2024-02-02|2025-05-05 18:29:23|Inactive   |
+-----------+----------+-------------------+-----------+
```

The query returns the latest rows only, and those sit in `2024-01-01` and `2024-02-01`. The older rows sit in `2024-01-02` and `2024-02-02`. The query produced nothing for those partitions, so dynamic mode left them alone. The snapshot summary confirms it: 2 records added, 2 deleted, 2 partitions changed.

In static mode, the same statement replaces all four partitions and leaves two rows. It works here only because the query reads the whole table.

## Case 2: An Incremental Load That Wipes History

This case follows the dbt report. The `orders` table holds 100 rows for 2026-11-01 and 80 for 2026-11-02. The next batch has 20 rows for 2026-11-03.

```sql
INSERT OVERWRITE lake.db.orders SELECT * FROM new_batch;
```

| Mode | Rows after the load |
|---|---|
| Dynamic | 2026-11-01: 100, 2026-11-02: 80, 2026-11-03: 20 |
| Static, no `PARTITION` clause | 2026-11-03: 20 |
| Static, `PARTITION (order_date = '2026-11-03')` | 2026-11-01: 100, 2026-11-02: 80, 2026-11-03: 20 |

Static mode without a clause deleted 180 rows, and the statement still reported success. If your dbt adapter or job doesn't pin the mode, the session default decides.

## What to Use Instead

Write the statement that says what you mean, so the mode can't change the result. `INSERT OVERWRITE` fits one job well: rebuilding complete partitions from a query that covers them.

**To remove duplicates, delete the rows you don't want:**

```sql
DELETE FROM lake.db.customer_fact t
WHERE EXISTS (
  SELECT 1 FROM lake.db.customer_fact n
  WHERE n.customer_id = t.customer_id AND n.modified_at > t.modified_at);
```

This left exactly the two latest rows and touched only the two partitions that held old rows.

This works when `modified_at` is never null and unique per customer. If two rows can share the latest timestamp, add a tie-breaker column, such as a version number or ingest ID, to the comparison.

**To load an incremental batch, merge it:**

```sql
MERGE INTO lake.db.orders t USING new_batch s ON t.order_id = s.order_id
WHEN MATCHED THEN UPDATE SET *
WHEN NOT MATCHED THEN INSERT *;
```

History stayed intact, and a rerun of the same batch updates rows instead of adding copies.

**If you keep `INSERT OVERWRITE`, pin the mode in the job itself:**

```sql
SET spark.sql.sources.partitionOverwriteMode = dynamic;
```

For a DataFrame write, use `df.writeTo("lake.db.orders").overwritePartitions()`, which is always dynamic. Iceberg ignores Spark's `partitionOverwriteMode` write option: in our Spark 3.5.7 test, `.option("partitionOverwriteMode", "dynamic")` still deleted the 180 older rows. Iceberg reads its own `overwrite-mode` option instead.

## Check the Snapshot Before You Trust the Result

Every Iceberg commit records what it changed, so you can verify an overwrite in one query:

```sql
SELECT operation,
       summary['added-records']           AS added,
       summary['deleted-records']         AS deleted,
       summary['changed-partition-count'] AS partitions
FROM lake.db.customer_fact.snapshots
ORDER BY committed_at DESC LIMIT 1;
```

If `deleted` is far larger than you expected, roll back to the previous snapshot before readers pick it up. Our post on [Iceberg production antipatterns](/resources/blog/apache-iceberg-production-antipatterns-2026) covers more of these traps.

## Overwrites in IOMETE

IOMETE runs Apache Spark with Iceberg tables, so the same two modes apply. Its [Iceberg write reference](/resources/reference/iceberg-tables/writes) recommends dynamic mode for `INSERT OVERWRITE` and `MERGE INTO` over both. New compute clusters in IOMETE 4.1.0 default to Spark 4.2.1. We ran the tests above on open-source Spark, not on an IOMETE cluster.

Set the mode per compute cluster or per job in its Spark configuration, so every statement on that cluster behaves the same way. For a bad overwrite that already ran, Iceberg's [`rollback_to_snapshot` procedure](/resources/reference/iceberg-tables/iceberg-procedures) restores the previous state.

## Sources

- [Apache Iceberg: Spark Writes](https://iceberg.apache.org/docs/latest/spark-writes/)
- [Apache Spark configuration: `spark.sql.sources.partitionOverwriteMode`](https://spark.apache.org/docs/latest/configuration.html)
- [Apache Impala: Using Impala with Iceberg tables](https://impala.apache.org/docs/build/html/topics/impala_iceberg.html)
- [Stack Overflow: Impala INSERT OVERWRITE on Iceberg table does not remove duplicates (May 2025)](https://stackoverflow.com/questions/79637512/impala-insert-overwrite-on-iceberg-table-does-not-remove-duplicates-despite-usin)
- [cloudera/dbt-impala issue #238 (November 2026)](https://github.com/cloudera/dbt-impala/issues/238)

<FAQSection faqs={[
  {
    "question": "Why does INSERT OVERWRITE leave duplicates in my Iceberg table?",
    "answer": "In dynamic overwrite mode, INSERT OVERWRITE replaces only the partitions that receive rows from the query. If deduplication removes every row from a partition, that partition is not touched, so its old rows stay. Use DELETE or MERGE INTO for deduplication instead. IOMETE's Iceberg write reference recommends MERGE INTO over INSERT OVERWRITE for this reason.",
    "answerContent": "In dynamic overwrite mode, INSERT OVERWRITE replaces only the partitions that receive rows from the query. If deduplication removes every row from a partition, that partition is not touched, so its old rows stay. Use DELETE or MERGE INTO for deduplication instead. IOMETE's Iceberg write reference recommends MERGE INTO over INSERT OVERWRITE for this reason."
  },
  {
    "question": "What is the difference between static and dynamic partition overwrite?",
    "answer": "Static overwrite deletes the partitions matched by the PARTITION clause, or the whole table when there is no clause. Dynamic overwrite deletes only partitions that receive new rows. Spark defaults to static; Impala always uses dynamic for partitioned Iceberg tables. On IOMETE, you can set spark.sql.sources.partitionOverwriteMode in a compute cluster's Spark config.",
    "answerContent": "Static overwrite deletes the partitions matched by the PARTITION clause, or the whole table when there is no clause. Dynamic overwrite deletes only partitions that receive new rows. Spark defaults to static; Impala always uses dynamic for partitioned Iceberg tables. On IOMETE, you can set spark.sql.sources.partitionOverwriteMode in a compute cluster's Spark config."
  },
  {
    "question": "Can INSERT OVERWRITE delete my whole Iceberg table?",
    "answer": "Yes. In Spark's default static mode, INSERT OVERWRITE without a PARTITION clause replaces every partition, even if the query returns rows for one date only. In our test, an incremental batch of 20 rows deleted 180 existing rows. Iceberg keeps the previous snapshot, so IOMETE users can restore it with the rollback_to_snapshot procedure.",
    "answerContent": "Yes. In Spark's default static mode, INSERT OVERWRITE without a PARTITION clause replaces every partition, even if the query returns rows for one date only. In our test, an incremental batch of 20 rows deleted 180 existing rows. Iceberg keeps the previous snapshot, so IOMETE users can restore it with the rollback_to_snapshot procedure."
  },
  {
    "question": "How do I set the partition overwrite mode in Spark?",
    "answer": "Set spark.sql.sources.partitionOverwriteMode to dynamic or static in the session or the job configuration. For DataFrame writes to Iceberg, use writeTo(table).overwritePartitions(), which is always dynamic; Iceberg ignores Spark's partitionOverwriteMode write option and reads its own overwrite-mode option. Pin it in the job so a changed default can't alter results. In IOMETE, a compute cluster or Spark job accepts it as a standard Spark config property.",
    "answerContent": "Set spark.sql.sources.partitionOverwriteMode to dynamic or static in the session or the job configuration. For DataFrame writes to Iceberg, use writeTo(table).overwritePartitions(), which is always dynamic; Iceberg ignores Spark's partitionOverwriteMode write option and reads its own overwrite-mode option. Pin it in the job so a changed default can't alter results. In IOMETE, a compute cluster or Spark job accepts it as a standard Spark config property."
  },
  {
    "question": "Does dbt insert_overwrite replace the whole table on Iceberg?",
    "answer": "It depends on the engine's overwrite mode, not only on dbt. With Impala, overwrites of partitioned Iceberg tables are dynamic, so untouched partitions stay, as a dbt-impala maintainer confirmed on Impala 4.5.0. With Spark, the session's partitionOverwriteMode decides. IOMETE runs Spark, so set the mode explicitly in the cluster or job config.",
    "answerContent": "It depends on the engine's overwrite mode, not only on dbt. With Impala, overwrites of partitioned Iceberg tables are dynamic, so untouched partitions stay, as a dbt-impala maintainer confirmed on Impala 4.5.0. With Spark, the session's partitionOverwriteMode decides. IOMETE runs Spark, so set the mode explicitly in the cluster or job config."
  }
]} />
