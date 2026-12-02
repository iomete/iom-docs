---
title: "Apache Iceberg Compatibility: A Lakehouse Buyer’s Guide"
description: "Check Apache Iceberg compatibility before choosing a lakehouse. Compare read/write support, catalogs, V2/V3 features, and test your full production data path."
keywords: [Apache Iceberg compatibility, Iceberg interoperability, Iceberg catalog, lakehouse evaluation]
slug: apache-iceberg-compatibility-lakehouse-guide
authors: aytan
tags2: [Technical, Educational]
topic: iceberg
format: guide
cover:
  theme: lake
  big: "Iceberg compatibility"
  caption: "A buyer's guide"
date: 12/01/2026
sidebar_label: "Apache Iceberg Compatibility"
hide_table_of_contents: false
last_update:
  date: 2026-12-01
  author: Aytan Jalilova
---

Apache Iceberg compatibility matters when your data moves beyond a single engine. A platform may read an Iceberg table yet lack the operations your ingestion pipeline, transformation jobs, or downstream queries need.

Imagine a proof of concept that stops after loading a table and running `SELECT`. It proves the engine can read that table. It doesn't prove another engine will see an update correctly, handle a changed schema, or access the table through your chosen catalog.

Before choosing a lakehouse, test the path your data will actually take. Start with feature coverage, then check how the components work together.

{/* truncate */}

import FAQSection from '@site/src/components/FAQSection';

## What Does Apache Iceberg Compatibility Mean?

Apache Iceberg compatibility means an engine or service can correctly perform specific operations on Iceberg tables, using particular format versions and catalog integrations. It isn't a single yes-or-no property. Reading a table, writing updates, handling deletes, and maintaining snapshots are separate capabilities that you need to verify for your workload.

An open table format gives different systems a shared specification. It doesn't make their implementations identical.

Your evaluation should distinguish three things:

- **Table format version:** the features and metadata your tables use.
- **Engine and connector versions:** the software interpreting and changing those tables.
- **Catalog integration:** how clients discover tables and commit changes.

A version number without context isn't enough. An engine release, an Iceberg library release, and an Iceberg table format version refer to different things.

## Reading a Table Is Only the First Test

Read support doesn't establish write support or compatibility with every kind of change. If your workload includes corrections, upserts, or deletes, test those operations before treating a successful query as proof of interoperability.

Build a capability list from your actual pipeline:

| Workload | What to Verify |
|---|---|
| Append-only ingestion | New rows become visible to every intended reader. |
| Upserts | `MERGE` inserts new records and updates existing ones correctly. |
| Record deletion | Each reader excludes deleted records after refreshing table state. |
| Schema changes | Readers handle supported column additions, renames, and type changes. |
| Historical queries | Required snapshots remain accessible within your retention window. |

Also check prerequisites. The [Apache Iceberg Spark write documentation](https://iceberg.apache.org/docs/latest/spark-writes/) identifies operations that require Iceberg Spark extensions.

For updates and deletes, include the write modes you'll use in production. Iceberg can record a deleted row in several ways. Copy-on-write rewrites the affected data files. Merge-on-read writes position delete files or, in V3 tables, deletion vectors. Streaming writers such as Flink can also write equality delete files.

Don't assume a reader that handles rewritten data files will handle each of the others.

The useful question isn't “Can this engine query Iceberg?” It's “Can every reader correctly interpret the tables our writers produce?”

## Checking V2 and V3 Support

Check compatibility against the table format version and the individual features you intend to use. A general V3 label isn't enough to establish that every engine in your stack supports every V3 capability.

V3 adds deletion vectors, row lineage, default column values, and new types such as variant, geometry, and nanosecond timestamps. An engine can support some of these and not others.

Separate features you need now from features you might adopt later. A new data type or deletion mechanism can affect downstream readers even when your ingestion job succeeds.

IOMETE's [Spark 4 feature reference](/resources/reference/spark-4-features#deletion-vectors) documents one such case. Delete records from a V3 table on a cluster running compute image 4.x, then run `SELECT` from a cluster on compute image 3.x, and the deleted records come back. The delete succeeded. The older reader didn't apply it.

Before changing table format versions:

1. List every reader and writer, including scheduled jobs and external tools.
2. Record their exact engine and connector versions.
3. Identify the features the change introduces.
4. Test those features across the full path in an isolated environment.

Keep the test results with your upgrade plan. A table upgrade shouldn't become an unplanned compatibility test for the reporting team.

## Checking Catalog Access and Commit Behavior

A catalog connection establishes only part of the path to a usable table. You also need working authentication, storage access, and the required read or commit operations.

Test the catalog with the identities your workloads will use. An administrator successfully listing tables doesn't prove a production service account can read their data or commit an update.

Your test should answer:

- Can the client discover and load the intended table?
- Can it access the underlying data and metadata files?
- Can an authorized writer commit changes?
- Does another client see the committed state after refreshing?
- What happens when two writers attempt conflicting changes?

For the mechanics behind the last two checks, see our explanation of [Iceberg transactions and the catalog’s role](/resources/blog/apache-iceberg-acid-transactions-catalog).

Keep access controls in scope, too. Don't assume a policy configured in one query service automatically governs another engine's direct storage access.

## Using the Iceberg Compatibility Matrix

Use the [Apache Iceberg Compatibility Matrix](https://icebergmatrix.org/) to compare feature support across engines and catalogs, then validate the operations your workloads depend on in your own environment. The community-driven matrix helps you narrow the evaluation before you start a proof of concept.

It separates engines, ingestion tools, and catalogs. Its engine view includes V2/V3 filters and categories such as row-level operations, partitioning, table management, and read/write support.

Start with your required features rather than counting checkmarks:

1. Select the engines and catalog integrations you plan to use.
2. Check the relevant table format version.
3. Inspect partial-support entries and any available evidence.
4. Turn unknown or unsupported requirements into explicit evaluation questions.

Treat a “Tested” label as evidence to inspect, not certification of your deployment. A community matrix can't establish your access configuration, workload correctness, or performance.

IOMETE appears in the matrix with a “Tested” label. We [contributed that entry ourselves](https://github.com/Neuw84/iceberg-matrix/pull/111): IOMETE engineers ran the matrix's Spark test suite by hand on IOMETE (Spark 4.2), against the platform's own REST catalog.

At the time of writing, the entry also marks what doesn't work there, including writing equality deletes, default column values on Iceberg tables, and nanosecond timestamps. The same rule applies to our entry as to any other: verify the release and operations you intend to deploy.

## Testing Evolution and Maintenance

Include schema changes, partition changes, and maintenance in your compatibility test. Your tables won't remain in the state they had on the first day of the proof of concept.

Iceberg supports schema and partition evolution through metadata changes. Existing files can retain an earlier partition layout while new files use an updated one. The [Apache Iceberg evolution documentation](https://iceberg.apache.org/docs/latest/evolution/) explains these behaviors.

Test a supported column addition and a partition-spec change, then read both old and new records through every required engine. On IOMETE, the [Iceberg DDL reference](/resources/reference/iceberg-tables/ddl) covers `ALTER TABLE ... ADD COLUMN` and `ADD PARTITION FIELD`.

Maintenance needs its own acceptance criteria. Check who runs compaction, how retention works, and whether historical queries still meet your requirements afterward. The [Apache Iceberg maintenance documentation](https://iceberg.apache.org/docs/latest/maintenance/) describes snapshot expiration, orphan file cleanup, and compaction. IOMETE's [maintenance reference](/resources/reference/iceberg-tables/maintenance) shows the matching procedures.

Snapshot expiration removes access to expired snapshots. Agree on the required history before scheduling cleanup, not after an analyst needs an older version.

## Building a Proof of Concept Around One Data Path

A useful compatibility test follows one dataset through ingestion, changes, reads, and maintenance. A small, controlled dataset makes correctness easier to inspect than a large benchmark with no known expected result.

For example, create an isolated orders table with known IDs, amounts, and statuses. Use your planned ingestion path and every downstream reader.

| Step | Action | Acceptance Check |
|---|---|---|
| 1 | Insert the initial orders. | The writer and every reader return the expected IDs, counts, and totals. |
| 2 | Apply an update and insert through `MERGE`. | Readers show each expected change without duplicates. |
| 3 | Delete a known order. | Readers exclude it from the current table state. |
| 4 | Add a supported column and write new rows. | Old and new records return the expected values. |
| 5 | Change the partition specification. | Queries return correct results across both layouts. |
| 6 | Run compaction. | Logical results remain unchanged. |
| 7 | Test snapshot retention and expiration. | Retained history stays accessible; expired history doesn't. |
| 8 | Run two conflicting writes at the same time. | The system reports or resolves the conflict as documented, and no committed change is lost. |

Record configurations, expected outputs, actual outputs, and failures. Run destructive retention tests only on disposable data.

For an IOMETE evaluation, the [Iceberg write reference](/resources/reference/iceberg-tables/writes) documents supported SQL operations and their behavior. The [REST catalog integration guide](/resources/user-guide/spark-catalogs/external-rest) covers connecting an existing REST catalog.

Then evaluate deployment and governance separately from table compatibility. IOMETE is a self-hosted lakehouse; its [data security architecture](https://iomete.com/product/architecture/data-security) describes that deployment model and its access controls.

An open format answers how your tables are represented. Your evaluation still needs to establish who can access them, who operates the platform, and whether your full workload works.

## Sources

- [Apache Iceberg Compatibility Matrix](https://icebergmatrix.org/)
- [Apache Iceberg Spark Writes](https://iceberg.apache.org/docs/latest/spark-writes/)
- [Apache Iceberg Evolution](https://iceberg.apache.org/docs/latest/evolution/)
- [Apache Iceberg Maintenance](https://iceberg.apache.org/docs/latest/maintenance/)

<FAQSection faqs={[
  {
    "question": "Does Apache Iceberg Compatibility Mean Full Read and Write Support?",
    "answer": "No. Read support doesn't establish support for inserts, updates, deletes, or every table feature. Check each required operation against your engine, connector, and table format versions. For example, IOMETE's write reference covers INSERT INTO, MERGE INTO, INSERT OVERWRITE, and DELETE FROM as separate operations, so you can check each one your pipeline uses.",
    "answerContent": "No. Read support doesn't establish support for inserts, updates, deletes, or every table feature. Check each required operation against your engine, connector, and table format versions. For example, IOMETE's write reference covers INSERT INTO, MERGE INTO, INSERT OVERWRITE, and DELETE FROM as separate operations, so you can check each one your pipeline uses."
  },
  {
    "question": "How Can You Test Iceberg Interoperability Across Engines?",
    "answer": "Test interoperability by writing controlled changes through one engine and checking the expected results through every required reader. Include updates, deletes, schema changes, and maintenance. In an IOMETE evaluation, use the documented write operations against an isolated table connected through your intended catalog.",
    "answerContent": "Test interoperability by writing controlled changes through one engine and checking the expected results through every required reader. Include updates, deletes, schema changes, and maintenance. In an IOMETE evaluation, use the documented write operations against an isolated table connected through your intended catalog."
  },
  {
    "question": "Is an Iceberg REST Catalog Enough to Guarantee Compatibility?",
    "answer": "No. A REST catalog provides a standard interface, but you still need compatible clients, authentication, storage access, and operation support. IOMETE documents connecting to existing REST catalogs; a successful connection should be followed by workload-level read and write tests.",
    "answerContent": "No. A REST catalog provides a standard interface, but you still need compatible clients, authentication, storage access, and operation support. IOMETE documents connecting to existing REST catalogs; a successful connection should be followed by workload-level read and write tests."
  }
]} />
