---
title: Rest Catalog
sidebar_label: Rest Catalog
description:
  Configure and manage Rest Catalogs in IOMETE — one catalog for Iceberg and
  Paimon tables, and for CSV, JSON, Parquet, ORC, and Text files.
last_update:
  date: 12/25/2026
  author: Shahriyar Novruzov
---

import Img from '@site/src/components/Img';

:::warning Preview Feature

Rest Catalog is a **preview feature** introduced in IOMETE v3.16.0. It is
intended for evaluation and feedback — **not for production use**. Earlier
releases call it Enterprise Catalog.

- Breaking changes may occur before general availability
- Please share your feedback with your IOMETE representative or
  [open a ticket](https://iomete.atlassian.net/servicedesk/customer/portals) on
  our support portal

:::

## Overview

Rest Catalog is a data catalog that holds **Iceberg** and **Paimon** tables
side by side. CSV, JSON, Parquet, ORC, and Text files are Paimon
[format tables](#format-tables) in it. **Avro**, **Delta Lake**, and **Hudi**
are not supported.

Traditional Spark setups rely on `spark_catalog` (the session catalog) which
uses **Hive Metastore** underneath. While Hive Metastore supports multiple
formats, it has significant limitations:

- **Single namespace** — All multi-format tables live in `spark_catalog`; you
  cannot create additional multi-format catalogs
- **Legacy technology** — Hive Metastore is aging infrastructure with known
  security vulnerabilities and performance bottlenecks
- **Suboptimal Iceberg support** — Forces users to create separate Iceberg REST
  Catalogs, fragmenting table management
- **Scalability constraints** — Performance degrades significantly with large
  table counts

Rest Catalog addresses these limitations by:

- **Multiple catalog instances** — Create as many multi-format catalogs as
  needed, each with isolated namespaces
- **Modern architecture** — Built on top of the Iceberg Catalog with
  format-agnostic design, eliminating Hive Metastore dependencies
- **Format unification** — Manage Iceberg and Paimon tables alongside flat
  files (Parquet, JSON, CSV, etc.) in a single catalog
- **Auto-configuration** — Simplified setup requiring only name and warehouse;
  connection properties and internal routing configured automatically

Rest Catalog is currently only accessible by IOMETE workloads: Lakehouses,
Spark jobs, and Jupyter notebooks.

## Architecture

Rest Catalog is built on top of the [Iceberg Catalog](./internal.md). In Spark,
the Rest Catalog Plugin sends each table to the Spark catalog of its format:

- **Iceberg tables** go to Iceberg's Spark catalog, as in an Iceberg Catalog
- **Paimon tables**, format tables included, go to Paimon's Spark catalog
- Schemas (namespaces) and views are Iceberg's
- Connection properties (REST endpoint, storage type, internal routing) are
  **auto-configured** — no manual S3 credentials or endpoint configuration
  required

This architecture means Rest Catalog inherits the reliability of Iceberg
REST Catalog while extending format support beyond Iceberg.

## Supported Formats

| Format                     | Status                                    |
| -------------------------- | ----------------------------------------- |
| Iceberg                    | ✅ Available                              |
| Paimon                     | ✅ Available, once [enabled](#enabling-paimon-tables) |
| CSV, JSON, Parquet, ORC, Text | ✅ Available as Paimon [format tables](#format-tables) |
| Avro                       | ❌ Not supported                          |
| Delta Lake                 | ❌ Not supported                          |
| Hudi                       | ❌ Not supported                          |

Paimon tables and format tables need a Spark image that carries Paimon:
4.2.1-v2 or 3.5.9-v2, or later. Both lines behave the same way.

## Creating a Rest Catalog

On the admin portal, locate **Spark Catalogs** on the sidebar (under **Data
Governance**) and click **+ New Spark Catalog**.

Select **Rest Catalog** from the **Managed Catalogs** section.

<Img src="/img/user-guide/spark-catalogs/enterprise-catalog-create.png" alt="Rest Catalog creation form" maxWidth="600px" />

Provide the following:

- **Name** — A unique name for the catalog
- **Warehouse** — The S3-compatible warehouse URL for table storage

All other settings are automatically configured by the platform. Any values provided are treated as overrides — none are required.

### Validating and Saving

Click **Test Connection** to validate connectivity and permissions, then click
**Create**.

<Img src="/img/user-guide/spark-catalogs/enterprise-catalog-test-connection.png" alt="Rest Catalog test connection" maxWidth="600px" />

Due to caching, the catalog might take a few seconds to become available in the
platform and on applications.

---

## Enabling Paimon Tables

Iceberg tables work in every Rest Catalog. Paimon tables, format tables
included, are off by default and need two switches, in this order:

1. **The deployment switch** — add `features.paimon.enabled: true` to your
   data plane Helm `values.yaml`. Until it is on, no Paimon table can exist in
   any Rest Catalog.
2. **The Paimon tables rollout flag** (`paimonTables`) — turn it on in the
   admin panel under **Administration → Feature Flags** (see
   [Managing Feature Flags](../feature-flags/managing-feature-flags.md)). It
   lets Spark compute clusters and Spark jobs open Paimon tables. A compute
   cluster picks it up when it restarts, and a Spark job on its next run. A
   scheduled job keeps its old settings until it is redeployed (edited,
   suspended, or resumed).

Without them, Iceberg tables keep working, compute clusters and Spark jobs
leave Paimon tables out of table listings, and creating a Paimon table fails
with an error that says what is missing. That error calls the deployment
switch `app.paimon.enabled`.

## Creating Tables

The `USING` clause decides the format of a new table:

| Statement                                     | Creates                                          |
| --------------------------------------------- | ------------------------------------------------ |
| No `USING`, or `USING iceberg`                | An Iceberg table                                 |
| `USING paimon`                                | A Paimon table                                   |
| `USING csv`, `json`, `parquet`, `orc` or `text` | A Paimon [format table](#format-tables)        |
| `USING avro` or `USING delta`                 | Nothing: refused as not supported                |

For example, in a Rest Catalog named `ec`:

```sql
CREATE TABLE ec.sales.orders (id INT, amount DOUBLE);                 -- Iceberg
CREATE TABLE ec.sales.events (id INT, kind STRING) USING paimon;     -- Paimon
CREATE TABLE ec.sales.feed   (id INT, line STRING) USING csv;        -- format table
CREATE TABLE ec.sales.legacy (id INT, total DOUBLE) USING parquet
  LOCATION 's3://bucket/exports/legacy/';                             -- format table over existing files

SELECT * FROM ec.sales.orders o JOIN ec.sales.events e ON o.id = e.id;
```

`df.write.saveAsTable(...)` without a format creates an Iceberg table, because
IOMETE compute clusters and Spark jobs set Spark's default source to `iceberg`.

:::warning `USING parquet` and `USING orc` differ from an Iceberg Catalog
In an [Iceberg Catalog](./internal.md), `USING parquet` or `USING orc` creates
an Iceberg table that stores its data in that file format. In a Rest Catalog
they create a Paimon format table. For an Iceberg table with ORC files, write
`USING iceberg TBLPROPERTIES ('write.format.default' = 'orc')`.
:::

A Paimon table always lives in a directory the catalog chooses, so `LOCATION`
is refused for it. Table options that keep its files somewhere else, such as
`data-file.external-paths`, or that load a class or call a URL, such as
`commit.callbacks`, are refused too.

### Format Tables

A format table is a directory of CSV, JSON, Parquet, ORC, or Text files that the
catalog knows by name. You read and write it with SQL like any other table.

- **Without `LOCATION`**, the catalog creates a new directory for the table
  under its schema's location.
- **With `LOCATION`**, the table reads and writes the files in that directory,
  such as files another tool exported. The location must be a directory in a
  bucket, such as `s3://bucket/directory/`.

Format tables are files, not snapshots, so they have limits that Iceberg and
Paimon tables don't:

- No `UPDATE`, `DELETE`, or time travel (`VERSION AS OF`, `TIMESTAMP AS OF`).
- Partitions come from the directory layout, not from the catalog.
- No primary key.
- You can add columns at the end. You can't drop, rename, or move columns, or
  change the file format, the partition columns, or the options that say how
  the files are parsed (such as a CSV delimiter).
- A format table can't be replaced, and can't replace another table (see
  [Replacing Tables](#replacing-tables)).

On a compute cluster with path access control on
(`spark.iomete.security.pathAccessControl.enabled`), every statement that names
a location is refused, so a format table over existing files can't be created
there.

## Procedures

In a Rest Catalog, the schema of a procedure names the table format it is for:

```sql
CALL ec.iceberg.rewrite_data_files(table => 'sales.orders');
CALL ec.paimon.compact(table => 'sales.events');
CALL ec.paimon.create_tag(table => 'sales.events', tag => 'v1');
```

- `ec.iceberg.<procedure>` runs Iceberg's procedures. `ec.system.<procedure>`
  is another name for it, so jobs written for an Iceberg Catalog keep working.
- `ec.paimon.<procedure>` runs Paimon's procedures. Paimon's usual name,
  `ec.sys.<procedure>`, is refused with an error that names `ec.paimon`.
- Only Paimon's table maintenance procedures run: compacting and rescaling
  (`compact`, `compact_plan`, `compact_task`, `rescale`, `compact_manifest`),
  expiring (`expire_snapshots`, `expire_changelogs`, `expire_tags`), tags,
  branches, consumers, rollbacks, `remove_orphan_files`, `purge_files`, and the
  index procedures (`create_global_index`, `rewrite_file_index`). Every other
  Paimon procedure is refused, and so is a call that passes the `options` or
  `options_map` argument.
- Iceberg and Paimon have different procedures, and procedures that do the
  same job have different names or parameters. For example, Iceberg compacts
  with `rewrite_data_files` and Paimon with `compact`. See each project's
  documentation for its procedures.
- The `table` argument can be written with or without the catalog name:
  `'sales.events'` or `'ec.sales.events'`.
- A procedure refuses a table of the other format.
  `CALL ec.iceberg.expire_snapshots(table => 'sales.events')` fails because
  `events` is a Paimon table.

## Dropping, Purging, and Replacing Tables

### Dropping and Purging

`DROP TABLE` removes any table from the catalog and keeps its files.

`DROP TABLE ... PURGE` also deletes the files:

- **Iceberg table** — as in an Iceberg Catalog: Spark drops the table, then
  deletes the files its metadata points to.
- **Paimon table, or format table created without `LOCATION`** — the catalog
  drops the table and deletes its directory. If the delete fails, the catalog
  retries it later.
- **Format table created with `LOCATION`** — refused, because those files
  belong to whoever wrote them. Use `DROP TABLE` without `PURGE`.

Purging a Paimon table or format table is also refused when the catalog's
storage is set not to delete files (`s3.delete-enabled` is `false`).

### Replacing Tables

`CREATE OR REPLACE TABLE` and `REPLACE TABLE ... AS SELECT` replace a table in
one step: readers see the old table until the new one is ready, and a replace
that fails leaves the old table as it was.

- **Iceberg table** — replaced as in an Iceberg Catalog.
- **Paimon table** — the new table is written under a temporary name, then
  takes the old table's name. It has none of the old table's snapshot history.
  The old table's files are kept for 24 hours so queries still reading them can
  finish, then deleted. Write `USING paimon` in the
  statement: without it, the statement asks for an Iceberg table and is
  refused.
- **A different format** — refused. A replace keeps the table's format, so
  replacing an Iceberg table with a Paimon table, or the other way around,
  fails. Create the new table under another name, then drop the old one.
- **Format tables** — can't be replaced, and can't replace another table. Only
  a Paimon table (`USING paimon`) replaces a Paimon table.

`df.write.mode("overwrite").saveAsTable(...)` on a Paimon table is refused,
because it would replace the table and lose its primary key and options. Use
`df.write.mode("overwrite").insertInto(...)` or `INSERT OVERWRITE` instead.
`insertInto` matches columns by position, not by name.

---

## Current Features

- **Multi-format read/write** — Iceberg and Paimon tables, and CSV, JSON, ORC,
  Parquet, and Text format tables, in a single catalog
- **Auto-configured connections** — REST endpoint, storage type, and internal
  routing require no manual setup
- **Simplified creation** — Only name and warehouse required; no S3 credentials
  needed
- **IOMETE workload access** — Available to Lakehouses, Spark jobs, and Jupyter
  notebooks

## Known Issues

The following issues are present in the current preview release and will be addressed in future releases:

- **Paimon system tables** — Of Paimon's system tables, only `snapshots`,
  `schemas`, `options`, `tags`, `branches`, `consumers`, and
  `aggregation_fields` can be read, as `ec.sales.events.snapshots` or
  `` ec.sales.`events$snapshots` ``. The others, such as `audit_log` and
  `files`, are refused, because the access policies of the table would not
  cover them.
- **Paimon table types** — Only Paimon tables and format tables can be created.
  Other Paimon table types, such as object tables, are refused.
- **Views are Iceberg views** — Views in a Rest Catalog are Iceberg views.
- **No stored functions** — Functions can't be stored in a Rest Catalog, and
  Paimon's functions, such as `max_pt`, are not available.
- **Tables from earlier releases** — CSV, JSON, Parquet, ORC, Text, and Avro
  tables that earlier releases created in a Rest Catalog (then called
  Enterprise Catalog) can't be used anymore. To read CSV, JSON, Parquet, ORC, or
  Text files again, create a format table under a new name with `LOCATION` set
  to their directory.

These are known limitations under active development. If you encounter additional issues, please [open a ticket](https://iomete.atlassian.net/servicedesk/customer/portals) on our support portal or contact your IOMETE representative.

---

## Planned Features

The following capabilities are under development for future releases:

- **External REST API access** — Expose catalogs to external compute engines
  with token-based authentication
- **Namespace & table-level ACLs** — GRANT/REVOKE permissions via Data Security
- **JDBC/ODBC discovery** — Register catalogs for BI tool auto-discovery
- **Hive Metastore migration utility** — Migrate existing Hive-managed tables
  into Rest Catalog
- **Delta Lake & Hudi support** — Extend format coverage to include Delta Lake
  and Hudi tables
- **Column-level lineage & tags** — Track data flow and annotate columns with
  metadata
- **Fine-grained privileges** — Column-level access, row filters, and data
  masking

---

## Catalog Comparison

|                        | `spark_catalog` (Hive Metastore)                               | Rest Catalog                                                                   | Iceberg Catalog                                                     |
| ---------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------- |
| **Formats**            | Avro, CSV, JSON, ORC, Parquet, Text.<br/> Iceberg (suboptimal) | Iceberg, Paimon, and CSV, JSON, ORC, Parquet, Text format tables.<br/> Delta Lake & Hudi (planned) | Iceberg only                                                        |
| **Multiple instances** | ❌ Single session catalog only                                 | ✅ Create multiple catalogs                                                    | ✅ Create multiple catalogs                                         |
| **Architecture**       | Legacy (Hive Metastore)                                        | Modern (Iceberg REST-based)                                                    | Modern (Iceberg REST)                                               |
| **Setup**              | Pre-configured                                                 | Auto-configured (name + warehouse only)                                        | Auto-configured when internal; manual S3 config for external access |
| **External access**    | N/A (session catalog only)                                     | Planned — currently internal only                                              | REST API with token authentication                                  |
| **Access delegation**  | N/A                                                            | Planned                                                                        | Credential vending & remote signing                                 |
| **Status**             | Production (legacy)                                            | Preview                                                                        | Production-ready                                                    |

---

## Providing Feedback

Rest Catalog is in **preview** and we actively encourage you to try it
out. Your feedback directly shapes its development — every issue reported,
feature requested, or workflow shared helps us build a better product.

- Contact your **IOMETE representative** with questions, ideas, or issues
- [Open a ticket](https://iomete.atlassian.net/servicedesk/customer/portals) on
  our support portal for technical support
