---
title: System Tables
description: Learn about IOMETE system tables used for internal platform operations, audit logging, and event streaming.
last_update:
  date: 11/29/2026
  author: Tural
---

IOMETE system tables live in the `spark_catalog.iomete_system_db` database. These tables give you a SQL-queryable view into key platform activity, including audit events, data access decisions, and Iceberg read/write metrics. All tables are automatically populated by the IOMETE Event Stream pipeline, so you can analyze platform behavior directly using SQL.

Most system tables need no setup: the platform creates them and they fill in on their own. Only the two Iceberg report tables are yours to create. Once a table exists, you can query it like any other Iceberg table.

:::info Before you begin
Automatic table creation and the `system-tables` access policy come with IOMETE 4.1.0. On versions before 4.1.0, nothing is created for you: run the `CREATE TABLE` statement below for every table you want, and every user can query them.

On 4.1.0 and later:

- **Created for you.** The platform creates `platform_event_logs` and `query_archive` always, and `data_access_audit` while the `dataAccessAudit` flag is on. They appear within minutes of startup, and the platform retries every 5 minutes until the catalog is reachable. If a table already exists, for example one you created by hand, the platform only adds the columns it's missing. Nothing is altered or dropped.
- **Created by you.** The platform doesn't create `iceberg_commit_report` or `iceberg_scan_report`. Run their `CREATE TABLE` statements (below) once, as the data plane admin or a user in the `system-tables` policy's exception. Until a table exists, its events are dropped and the services that send them log errors. Your queries, commits, and data access still succeed.
- **Restricted to the admin.** Only the data plane admin can query system tables until you grant others access. See [Accessing System Tables](#accessing-system-tables).
:::

## Enabling System Tables

Knowing which flag controls which table saves you from guessing during setup. This table maps each system table to the feature flag that switches it on:

| System table | Feature flag | Default | Notes |
| --- | --- | --- | --- |
| `platform_event_logs` | _none_ | Always on | Created automatically. |
| `data_access_audit` | `dataAccessAudit` | Enabled | Created automatically while the flag is on. Also writes to Ranger's own S3 audit store (see below). |
| `iceberg_commit_report` | `icebergMetrics` | Enabled | You create this table. A single flag covers both Iceberg report tables. |
| `iceberg_scan_report` | `icebergMetrics` | Enabled | You create this table. A single flag covers both Iceberg report tables. |
| `query_archive` | `sqlEditorV2` | Disabled | Created automatically. A rollout flag, set in the admin panel rather than Helm values. |

A table that exists but has its feature flag off just stays empty until you enable it. No errors, no surprises. If you turn `dataAccessAudit` on later, the platform creates `data_access_audit` within 5 minutes.

You set these flags in your data plane Helm chart's `values.yaml`, under the `features` block. Each flag follows the `features.<flag>.enabled` notation:

```yaml
features:
  dataAccessAudit:
    enabled: true   # data_access_audit
  icebergMetrics:
    enabled: true   # iceberg_commit_report and iceberg_scan_report
```

Apply the change with a `helm upgrade` to roll it out.

If you don't plan to create the Iceberg report tables, set `icebergMetrics.enabled: false` so their reports aren't sent at all.

## Accessing System Tables

System tables hold audit data, so starting with IOMETE 4.1.0 they aren't open to every user. A built-in [data security policy](./data-security/access-policy.mdx) named `system-tables` denies all users all access to `spark_catalog.iomete_system_db`, covering every table and column in it. The one exception is the data plane admin: the user set as `adminUser.username` in your Helm values, in lowercase.

- **Added once per install.** The platform adds the policy on a fresh install of 4.1.0 or later, or on the first start after you upgrade to 4.1.0.
- **Yours to change.** Manage it in **Data Security** like any other policy: add users or groups to its exception (an audit team's group, for example), disable it, or delete it. Your edits stick, and the platform doesn't recreate a policy you deleted. The exception only lifts the deny; it doesn't grant access on its own. On a standard install, the built-in `default` policy already allows every user on `spark_catalog`, so adding someone to the exception is enough. If you've narrowed or removed that policy, also give them an allow rule (`select`, for example) on `iomete_system_db`.
- **The admin stays exempt.** On every start, the platform puts the current data plane admin back in the exception if they're missing, so renaming the admin in your Helm values doesn't lock the new name out. It never removes anyone from the exception.
- **The platform's writers aren't affected.** Events keep flowing into the tables whatever the policy says.

The policy covers the whole database, so any other tables in `iomete_system_db`, such as the query, Spark job, and maintenance archives, are admin-only too.

:::warning After upgrading
Users other than the data plane admin who queried these tables directly, from the SQL Editor, a BI tool, or scheduled SQL, are denied once you upgrade to 4.1.0. Add them, or a group they belong to, to the `system-tables` policy's exception.
:::

### The Audit Page

The **Audit** page in the admin console reads `data_access_audit` itself, after checking that you have the [**Data Security and Audit Manager**](./iam/admin-roles.md) role. Audit managers don't need to be in the policy's exception just to use that page.

### Database Explorer

With `arrowFlightForDbExplorer` on (the default), the [Database Explorer](./sql-editor/database-explorer.md) lists `iomete_system_db` and its tables to users the `system-tables` policy lets read them. Other users don't see it.

The database isn't registered in the Hive metastore. So with `arrowFlightForDbExplorer` off, the Database Explorer doesn't list it, and neither does `SHOW DATABASES` in Spark. You can still query its tables by their full name.

---

## platform_event_logs

The `platform_event_logs` table stores all platform audit events. This includes user actions, service operations, and other platform-level activities.

:::note Enablement
This is the easiest one: no feature flag needed. The platform creates the table, and it populates automatically.
:::

For reference, this is the schema the platform creates on 4.1.0 and later. On earlier versions, run it to create the table.

```sql
CREATE TABLE IF NOT EXISTS spark_catalog.iomete_system_db.platform_event_logs (
  __id__ STRING NOT NULL COMMENT 'Unique identifier for the event',
  __ts__ TIMESTAMP NOT NULL COMMENT 'Timestamp when the event was recorded',
  __write_id__ STRING NOT NULL COMMENT 'Write batch identifier',
  user_id STRING COMMENT 'ID of the user who triggered the event',
  occurred_at TIMESTAMP COMMENT 'When the event actually occurred',
  service STRING COMMENT 'The service that generated the event',
  action STRING COMMENT 'The action that was performed',
  success BOOLEAN COMMENT 'Whether the action was successful',
  payload STRING COMMENT 'Additional event data in JSON format',
  token_id STRING COMMENT 'ID of the access token used, NULL for session logins',
  token_masked STRING COMMENT 'Masked access token, for example iomt_ABC…XYZ')
USING iceberg
PARTITIONED BY (days(__ts__), __write_id__);
```

For requests made with an access token, `token_id` and `token_masked` record which token was used, so you can tell a user's tokens apart and trace a leaked one. The full token is never stored. Requests from a session login leave both columns NULL.

To find every request made with one token, filter on its owner and the masked token shown in the **Access Tokens** list, since masked values are short and can repeat across users. Administrators can filter on `token_id` instead, which is unique and returned by the admin access token API:

```sql
SELECT occurred_at, user_id, service, action, success
FROM spark_catalog.iomete_system_db.platform_event_logs
WHERE user_id = '<user id>' AND token_masked = 'iomt_ABC…XYZ'
ORDER BY occurred_at DESC;
```

If you created this table before these columns existed, the platform adds them on its next start (4.1.0 and later). On earlier versions, add them yourself. Until you do, events are still recorded, just without the token:

```sql
ALTER TABLE spark_catalog.iomete_system_db.platform_event_logs ADD COLUMNS (
  token_id STRING COMMENT 'ID of the access token used, NULL for session logins',
  token_masked STRING COMMENT 'Masked access token, for example iomt_ABC…XYZ');
```

---

## data_access_audit

The `data_access_audit` table stores data access audit events. This includes all data access attempts, policy evaluations, and access control decisions.

:::note Enablement
Enable the `dataAccessAudit` feature flag (on by default), and the platform creates the table within minutes. Good to know: even while this table is missing, your audit data isn't lost. Ranger always writes a copy to its own audit store in object storage, partitioned by day as ORC files:

```
s3a://<your-bucket>/ranger/audit/day=yyyyMMdd/<hostname>-audit-data.orc
```

Once this table is in place, you get those same audit events in a convenient, SQL-queryable form alongside that Ranger store.
:::

For reference, this is the schema the platform creates on 4.1.0 and later. On earlier versions, run it to create the table.

```sql
CREATE TABLE IF NOT EXISTS spark_catalog.iomete_system_db.data_access_audit (
  __id__ STRING NOT NULL COMMENT 'Unique identifier for the audit record',
  __ts__ TIMESTAMP NOT NULL COMMENT 'Timestamp when the record was created',
  __write_id__ STRING NOT NULL COMMENT 'Write batch identifier',
  repositoryName STRING COMMENT 'Name of the repository being accessed',
  repositoryType INT COMMENT 'Type of repository',
  clientIP STRING COMMENT 'IP address of the client',
  accessType STRING COMMENT 'Type of access requested',
  resourcePath STRING COMMENT 'Path to the resource being accessed',
  logType STRING COMMENT 'Type of log entry',
  agentId STRING COMMENT 'ID of the agent',
  resultReason STRING COMMENT 'Reason for the access result',
  aclEnforcer STRING COMMENT 'ACL enforcer used',
  requestData STRING COMMENT 'Additional request data',
  resourceType STRING COMMENT 'Type of resource',
  accessResult INT COMMENT 'Result of the access attempt',
  eventDurationMS BIGINT COMMENT 'Duration of the event in milliseconds',
  eventId STRING COMMENT 'Unique event identifier',
  zoneName STRING COMMENT 'Security zone name',
  policyId BIGINT COMMENT 'ID of the policy evaluated',
  clientType STRING COMMENT 'Type of client',
  eventCount INT COMMENT 'Number of events',
  seqNum INT COMMENT 'Sequence number',
  sessionId STRING COMMENT 'Session identifier',
  eventTime BIGINT COMMENT 'Event time as epoch',
  additionalInfo STRING COMMENT 'Additional information',
  clusterName STRING COMMENT 'Name of the cluster',
  agentHostname STRING COMMENT 'Hostname of the agent',
  action STRING COMMENT 'Action performed',
  user STRING COMMENT 'User who performed the action',
  serviceType INT COMMENT 'Type of service',
  serviceName STRING COMMENT 'Name of the service',
  policyVersion INT COMMENT 'Version of the policy')
USING iceberg
PARTITIONED BY (days(__ts__), __write_id__);
```

---

## iceberg_commit_report

The `iceberg_commit_report` table captures detailed metrics for every Iceberg table commit operation. This includes information about data and delete file changes, record counts, and file sizes. It is useful for monitoring write activity, tracking table growth, and diagnosing commit performance.

:::note Enablement
The platform doesn't create this table, so run the statement below once, as the data plane admin or a user in the `system-tables` policy's exception. Until the table exists, commit reports are dropped. The `icebergMetrics` feature flag controls this table, and it's enabled by default, so commit metrics start flowing as soon as you create it. The same flag also powers `iceberg_scan_report`; turn it off if you don't want either report.
:::

```sql
CREATE TABLE IF NOT EXISTS spark_catalog.iomete_system_db.iceberg_commit_report (
  __id__ STRING NOT NULL COMMENT 'Unique identifier for the report',
  __ts__ TIMESTAMP NOT NULL COMMENT 'Timestamp when the report was recorded',
  __write_id__ STRING NOT NULL COMMENT 'Write batch identifier',
  table_name STRING COMMENT 'Fully qualified name of the Iceberg table',
  snapshot_id BIGINT COMMENT 'Snapshot ID created by the commit',
  sequence_number BIGINT COMMENT 'Sequence number of the snapshot',
  operation STRING COMMENT 'Type of operation (e.g., append, overwrite, delete)',
  total_duration_ns BIGINT COMMENT 'Total commit duration in nanoseconds',
  attempts BIGINT COMMENT 'Number of commit attempts',
  added_data_files BIGINT COMMENT 'Number of data files added',
  removed_data_files BIGINT COMMENT 'Number of data files removed',
  total_data_files BIGINT COMMENT 'Total number of data files after commit',
  added_delete_files BIGINT COMMENT 'Number of delete files added',
  removed_delete_files BIGINT COMMENT 'Number of delete files removed',
  total_delete_files BIGINT COMMENT 'Total number of delete files after commit',
  added_equality_delete_files BIGINT COMMENT 'Number of equality delete files added',
  removed_equality_delete_files BIGINT COMMENT 'Number of equality delete files removed',
  added_positional_delete_files BIGINT COMMENT 'Number of positional delete files added',
  removed_positional_delete_files BIGINT COMMENT 'Number of positional delete files removed',
  added_records BIGINT COMMENT 'Number of records added',
  removed_records BIGINT COMMENT 'Number of records removed',
  total_records BIGINT COMMENT 'Total number of records after commit',
  added_files_size_in_bytes BIGINT COMMENT 'Size of added files in bytes',
  removed_files_size_in_bytes BIGINT COMMENT 'Size of removed files in bytes',
  total_files_size_in_bytes BIGINT COMMENT 'Total file size in bytes after commit',
  added_positional_deletes BIGINT COMMENT 'Number of positional delete entries added',
  removed_positional_deletes BIGINT COMMENT 'Number of positional delete entries removed',
  total_positional_deletes BIGINT COMMENT 'Total positional delete entries after commit',
  added_equality_deletes BIGINT COMMENT 'Number of equality delete entries added',
  removed_equality_deletes BIGINT COMMENT 'Number of equality delete entries removed',
  total_equality_deletes BIGINT COMMENT 'Total equality delete entries after commit')
USING iceberg
PARTITIONED BY (days(__ts__), __write_id__);
```

---

## iceberg_scan_report

The `iceberg_scan_report` table captures detailed metrics for every Iceberg table scan operation. This includes information about planning duration, manifest and file scanning statistics, and filter expressions. It is useful for monitoring read performance, identifying inefficient queries, and optimizing table layouts.

:::note Enablement
The platform doesn't create this table either, so run the statement below once, as the data plane admin or a user in the `system-tables` policy's exception. Until the table exists, scan reports are dropped. The same `icebergMetrics` feature flag as `iceberg_commit_report` controls this table (enabled by default), so scan metrics populate as soon as you create it.
:::

```sql
CREATE TABLE IF NOT EXISTS spark_catalog.iomete_system_db.iceberg_scan_report (
  __id__ STRING NOT NULL COMMENT 'Unique identifier for the report',
  __ts__ TIMESTAMP NOT NULL COMMENT 'Timestamp when the report was recorded',
  __write_id__ STRING NOT NULL COMMENT 'Write batch identifier',
  table_name STRING COMMENT 'Fully qualified name of the Iceberg table',
  snapshot_id BIGINT COMMENT 'Snapshot ID that was scanned',
  filter_expression STRING COMMENT 'Filter expression applied during the scan',
  schema_id INT COMMENT 'Schema ID used for the scan',
  projected_field_ids STRING COMMENT 'Comma-separated list of projected field IDs',
  projected_field_names STRING COMMENT 'Comma-separated list of projected field names',
  total_planning_duration_ns BIGINT COMMENT 'Total scan planning duration in nanoseconds',
  result_data_files BIGINT COMMENT 'Number of data files in the scan result',
  result_delete_files BIGINT COMMENT 'Number of delete files in the scan result',
  total_data_manifests BIGINT COMMENT 'Total number of data manifests',
  scanned_data_manifests BIGINT COMMENT 'Number of data manifests scanned',
  skipped_data_manifests BIGINT COMMENT 'Number of data manifests skipped',
  total_delete_manifests BIGINT COMMENT 'Total number of delete manifests',
  scanned_delete_manifests BIGINT COMMENT 'Number of delete manifests scanned',
  skipped_delete_manifests BIGINT COMMENT 'Number of delete manifests skipped',
  total_file_size_in_bytes BIGINT COMMENT 'Total size of scanned data files in bytes',
  total_delete_file_size_in_bytes BIGINT COMMENT 'Total size of delete files in bytes',
  skipped_data_files BIGINT COMMENT 'Number of data files skipped',
  skipped_delete_files BIGINT COMMENT 'Number of delete files skipped',
  indexed_delete_files BIGINT COMMENT 'Number of indexed delete files',
  equality_delete_files BIGINT COMMENT 'Number of equality delete files',
  positional_delete_files BIGINT COMMENT 'Number of positional delete files')
USING iceberg
PARTITIONED BY (days(__ts__), __write_id__);
```

---

## query_archive

The `query_archive` table keeps the long-term history of queries run from the SQL Editor. Query Monitoring reads recent queries from the platform database, and an hourly job moves older ones here, so this is where you look for queries beyond that window — along with their status, duration, row count and execution metrics.

:::note Enablement
Unlike the other system tables, `sqlEditorV2` is a rollout flag you set in the admin panel under **Administration → Feature Flags**, not in your Helm values.

The platform creates this table whether or not the flag is on, so archival works from its first run.
:::

For reference, this is the schema the platform creates on 4.1.0 and later. On earlier versions, run it to create the table.

```sql
CREATE TABLE IF NOT EXISTS spark_catalog.iomete_system_db.query_archive (
  __id__ STRING NOT NULL COMMENT 'Unique identifier for the event',
  __ts__ TIMESTAMP NOT NULL COMMENT 'Timestamp when the event was recorded',
  __write_id__ STRING NOT NULL COMMENT 'Write batch identifier',
  query_id STRING COMMENT 'ID of the archived query',
  statement STRING COMMENT 'The SQL statement that was run',
  database_name STRING COMMENT 'Database the query ran against',
  namespace STRING COMMENT 'Kubernetes namespace of the compute cluster',
  compute_cluster STRING COMMENT 'Compute cluster that ran the query',
  source STRING COMMENT 'Where the query came from, such as the SQL Editor or an integration',
  domain STRING COMMENT 'Domain the query was run in',
  user_id STRING COMMENT 'ID of the user who ran the query',
  status STRING COMMENT 'Final status of the query',
  error_message STRING COMMENT 'Error text, null unless the query failed',
  row_count BIGINT COMMENT 'Number of rows returned',
  start_time BIGINT COMMENT 'When the query started, in epoch milliseconds',
  end_time BIGINT COMMENT 'When the query finished, in epoch milliseconds',
  duration BIGINT COMMENT 'How long the query took, in milliseconds',
  session_id STRING COMMENT 'Editor session the query belonged to',
  execution_id STRING COMMENT 'Spark execution ID',
  total_executor_time BIGINT COMMENT 'Total executor time across tasks, in milliseconds',
  total_memory_bytes BIGINT COMMENT 'Peak memory used, in bytes',
  performance_metrics STRING COMMENT 'Spark execution metrics in JSON format',
  cancelled_by STRING COMMENT 'ID of the user who cancelled the query, if cancelled',
  created_at BIGINT COMMENT 'When the query record was created, in epoch milliseconds')
USING iceberg
PARTITIONED BY (days(__ts__), __write_id__);
```
