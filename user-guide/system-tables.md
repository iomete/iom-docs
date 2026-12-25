---
title: System Tables
description: Learn about IOMETE system tables used for internal platform operations, audit logging, and event streaming.
last_update:
  date: 12/25/2026
  author: Vugar Dadalov
---

IOMETE system tables live in the `spark_catalog.iomete_system_db` database. These tables give you a SQL-queryable view into key platform activity, including audit events, data access decisions, and Iceberg read/write metrics. All tables are automatically populated by the IOMETE Event Stream pipeline, so you can analyze platform behavior directly using SQL.

You can query them like any other Iceberg table.

:::info Before you begin
From version 4.2.0, IOMETE creates the five tables on this page for you, whether or not their feature flags are on. The platform checks every minute: it creates a table that is missing, and adds any column a newer version introduces to a table you already have. It never renames, drops or changes the type of a column you have.

A table starts receiving data once its producer feature flag is on (see the summary below).

Before 4.2.0, run the `CREATE TABLE` statement for each table you want (provided below). Leave out `PARTITIONED BY`, and don't change the table's partitioning later. IOMETE decides how the table is partitioned and sets it up itself. If a table doesn't exist yet, you can lose the events written to it, and the services that send them log errors. Your queries, commits, and data access still succeed.
:::

## Who Can Read the System Tables

The five tables on this page record platform activity, data access decisions and every user's archived SQL. Like any other table, they follow your [data security policies](./data-security/access-policy.mdx).

A new install from 4.2.0 starts with two policies:

- `default` gives every user full access to `spark_catalog.default`.
- A second policy gives the data plane's admin user full access to `spark_catalog.iomete_system_db`, where the system tables live.

So on a new install, only the admin user can read the system tables at first. To let auditors, a dashboard or a report read them, add a policy for their users.

An upgraded install keeps the policies it had. Before 4.2.0, the `default` policy covers every database in `spark_catalog`, so every user can read, change and drop these tables. To limit them, first give the **Run as user** of every job a policy for the databases it writes to, since a job that loses access to its tables fails or skips data. Then narrow your `default` policy to the databases your users need, and add a policy for the users who need the system tables.

The platform also keeps these archives in `iomete_system_db`, and the same applies to them:

| Table | Contents |
| --- | --- |
| `activity_monitoring_compute_cluster` | Every finished SQL query, with its text, user and domain. |
| `activity_monitoring_spark_jobs` | Spark job run history, with each run's configuration. |
| `maintenance_evaluation_runs`, `maintenance_execution_runs`, `maintenance_sql_runs` | [Table Maintenance](./table-maintenance/deployment.md#archival-configuration) run history. |

Marketplace jobs write their own tables in `iomete_system_db` as their **Run as user**. On a new install, or once you narrow `default` on an upgraded one, give that user a policy for `spark_catalog.iomete_system_db`, or the jobs can't record their results.

Table maintenance doesn't run on the system tables or the archives above. IOMETE keeps them compacted and expires their snapshots itself.

## Enabling System Tables

Knowing which flag controls which table saves you from guessing during setup. This table maps each system table to the feature flag that switches it on:

| System table | Feature flag | Default | Notes |
| --- | --- | --- | --- |
| `platform_event_logs` | _none_ | Always on | Populated once the table exists. |
| `data_access_audit` | `dataAccessAudit` | Enabled | Also writes to Ranger's own S3 audit store (see below). |
| `iceberg_commit_report` | `icebergMetrics` | Enabled | A single flag covers both Iceberg report tables. |
| `iceberg_scan_report` | `icebergMetrics` | Enabled | A single flag covers both Iceberg report tables. |
| `query_archive` | `sqlEditorV2` | Disabled | A rollout flag, set in the admin panel rather than Helm values. |

A table that exists but has its feature flag off just stays empty until you enable it. No errors, no surprises.

You set these flags in your data plane Helm chart's `values.yaml`, under the `features` block. Each flag follows the `features.<flag>.enabled` notation:

```yaml
features:
  dataAccessAudit:
    enabled: true   # data_access_audit
  icebergMetrics:
    enabled: true   # iceberg_commit_report and iceberg_scan_report
```

Apply the change with a `helm upgrade` to roll it out.

---

## platform_event_logs

The `platform_event_logs` table stores all platform audit events. This includes user actions, service operations, and other platform-level activities.

:::note Enablement
This is the easiest one: no feature flag needed. It populates as soon as the table exists.
:::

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
USING iceberg;
```

For requests made with an access token, `token_id` and `token_masked` record which token was used, so you can tell a user's tokens apart and trace a leaked one. The full token is never stored. Requests from a session login leave both columns NULL.

To find every request made with one token, filter on its owner and the masked token shown in the **Access Tokens** list, since masked values are short and can repeat across users. Administrators can filter on `token_id` instead, which is unique and returned by the admin access token API:

```sql
SELECT occurred_at, user_id, service, action, success
FROM spark_catalog.iomete_system_db.platform_event_logs
WHERE user_id = '<user id>' AND token_masked = 'iomt_ABC…XYZ'
ORDER BY occurred_at DESC;
```

From 4.2.0, IOMETE adds these columns to an existing table itself. On earlier versions, if you created this table before these columns existed, add them. Until you do, events are still recorded, just without the token:

```sql
ALTER TABLE spark_catalog.iomete_system_db.platform_event_logs ADD COLUMNS (
  token_id STRING COMMENT 'ID of the access token used, NULL for session logins',
  token_masked STRING COMMENT 'Masked access token, for example iomt_ABC…XYZ');
```

---

## data_access_audit

The `data_access_audit` table stores data access audit events. This includes all data access attempts, policy evaluations, and access control decisions.

:::note Enablement
Enable the `dataAccessAudit` feature flag. Good to know: even before this table exists, your audit data isn't lost. Ranger always writes a copy to its own audit store in object storage, partitioned by day as ORC files:

```
s3a://<your-bucket>/ranger/audit/day=yyyyMMdd/<hostname>-audit-data.orc
```

Once this table is in place, you get those same audit events in a convenient, SQL-queryable form alongside that Ranger store.
:::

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
  eventCount BIGINT COMMENT 'Number of events',
  seqNum BIGINT COMMENT 'Sequence number',
  sessionId STRING COMMENT 'Session identifier',
  eventTime BIGINT COMMENT 'Event time as epoch',
  additionalInfo STRING COMMENT 'Additional information',
  clusterName STRING COMMENT 'Name of the cluster',
  agentHostname STRING COMMENT 'Hostname of the agent',
  action STRING COMMENT 'Action performed',
  user STRING COMMENT 'User who performed the action',
  serviceType INT COMMENT 'Type of service',
  serviceName STRING COMMENT 'Name of the service',
  policyVersion BIGINT COMMENT 'Version of the policy')
USING iceberg;
```

If you created this table by hand before 4.2.0, `eventCount`, `seqNum` and `policyVersion` may be `INT`. IOMETE never changes the type of a column you have, and the table keeps working. To match the layout above, widen them as a user who can change the table, such as the data plane admin user:

```sql
ALTER TABLE spark_catalog.iomete_system_db.data_access_audit ALTER COLUMN eventCount TYPE BIGINT;
ALTER TABLE spark_catalog.iomete_system_db.data_access_audit ALTER COLUMN seqNum TYPE BIGINT;
ALTER TABLE spark_catalog.iomete_system_db.data_access_audit ALTER COLUMN policyVersion TYPE BIGINT;
```

---

## iceberg_commit_report

The `iceberg_commit_report` table captures detailed metrics for every Iceberg table commit operation. This includes information about data and delete file changes, record counts, and file sizes. It is useful for monitoring write activity, tracking table growth, and diagnosing commit performance.

:::note Enablement
The `icebergMetrics` feature flag controls this table, and it's enabled by default. So once the table exists, commit metrics start flowing right away. The same flag also powers `iceberg_scan_report`.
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
USING iceberg;
```

---

## iceberg_scan_report

The `iceberg_scan_report` table captures detailed metrics for every Iceberg table scan operation. This includes information about planning duration, manifest and file scanning statistics, and filter expressions. It is useful for monitoring read performance, identifying inefficient queries, and optimizing table layouts.

:::note Enablement
The same `icebergMetrics` feature flag as `iceberg_commit_report` controls this table (enabled by default). Once the table exists, scan metrics populate automatically.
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
USING iceberg;
```

---

## query_archive

The `query_archive` table keeps the long-term history of queries run from the SQL Editor. Query Monitoring reads recent queries from the platform database, and an hourly job moves older ones here, so this is where you look for queries beyond that window — along with their status, duration, row count and execution metrics.

:::note Enablement
Unlike the other system tables, `sqlEditorV2` is a rollout flag you set in the admin panel under **Administration → Feature Flags**, not in your Helm values.

The SQL Editor itself works with or without this table — only archival needs it. Before 4.2.0, until you create the table, the hourly archival job fails and logs an error, and queries stay in the platform database rather than being lost. They are archived on the next run after you create it.
:::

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
USING iceberg;
```
