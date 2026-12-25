---
title: dbt Configuration Reference
sidebar_label: Configuration Reference
description: Reference for dbt-iomete connection, model, incremental, and Python model settings.
last_update:
  date: 12/25/2026
  author: Abhishek Pathania
---

# DBT Configuration Reference

For installation and a complete starter profile, see [Getting Started with dbt](./getting-started-with-iomete-dbt.md).

**Available Since** identifies the first published `dbt-iomete` version that supports a setting. When a setting gained new values later, its description identifies the newer version.

## Profile Settings

Add connection settings under an IOMETE output in `~/.dbt/profiles.yml`.

| Setting | Available Since | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `type` | 1.0.0 | Yes | — | Adapter type. Set this to `iomete`. |
| `host` | 1.0.0 | Yes | — | IOMETE hostname without the protocol (e.g., `example.iomete.com`). |
| `port` | 1.0.0 | No | `443` | IOMETE port. |
| `https` | 1.7.0 | No | `true` | Uses HTTPS when `true` and HTTP when `false`. |
| `dataplane` | 1.7.3 | Yes | — | IOMETE namespace/data plane name (e.g., `iomete-system`). |
| `domain` | 1.7.4 | Yes | — | IOMETE domain name (e.g., `analytics`). |
| `lakehouse` | 1.1.0 | Yes | — | Compute cluster name. |
| `catalog` | 1.7.7 | No | `spark_catalog` | Default catalog. The adapter also accepts `database` as the underlying dbt field name. |
| `schema` | 1.0.0 | Yes | — | Default database or schema where dbt creates objects. The value cannot contain a period. |
| `user` | 1.0.0 | Yes | — | IOMETE username. |
| `token` | 1.4.0 | Yes | — | [Personal access token](/user-guide/access-tokens/personal). Use an environment variable instead of storing the token in the profile. |
| `threads` | 1.0.0 | No | `1` | Maximum number of dbt model tasks that can run concurrently. |
| `connect_retries` | 1.0.0 | No | `0` | Number of times to try again when dbt cannot open a connection. See [Connection Retries and Timeouts](#connection-retries-and-timeouts). |
| `connect_timeout` | 1.0.0 | No | `120` | Seconds to wait between those attempts. Despite its name, this is not a network timeout. |
| `retry_all` | 1.0.0 | No | `false` | When `true`, also retries connection errors that are not HTTP errors, such as a hostname that cannot be resolved. |
| `request_timeout` | 1.12.1 | No | `120` | Seconds dbt waits for the compute cluster to answer a single request. Does not limit how long a query may run. |
| `fetch_timeout` | 1.12.1 | No | `3600` | Same as `request_timeout`, for requests that fetch query results. |
| `server_side_parameters` | 1.12.1 | No | `{}` | Mapping of Spark settings applied to every dbt session. Versions before 1.12.1 accept this setting but ignore it. See [Spark Session Settings](#spark-session-settings). |
| `list_relations_threads` | 1.8.2 | No | `100` | Maximum concurrent `DESCRIBE EXTENDED` queries used while listing relations. Applies to versions 1.8.2 through 1.12.0. Later versions ignore it. |

This profile runs up to four models at a time and retries up to twice when the compute cluster isn't ready:

```yaml title="~/.dbt/profiles.yml"
dbt_project:
  target: dev
  outputs:
    dev:
      type: iomete
      # Other connection settings omitted
      threads: 4
      connect_retries: 2
      connect_timeout: 30
      retry_all: false
```

### Spark Session Settings

Use `server_side_parameters` to apply Spark settings to every dbt session. The effect is the same as running `SET key=value` at the start of the session:

```yaml title="~/.dbt/profiles.yml"
      server_side_parameters:
        spark.sql.shuffle.partitions: "200"
```

The following limits apply:

- **Settings that Spark does not allow per session**, such as `spark.driver.memory`: The connection fails with Spark's error message. Configure these settings on the compute cluster instead.
- **Python models**: They run in their own Spark job and do not use these settings. Use `spark_job_overrides` in [Python Model Settings](#python-model-settings) instead.
- **Shared Spark sessions**: If the compute cluster sets `spark.sql.hive.thriftServer.singleSession` to `true` (the default is `false`), all connections share one Spark session. The settings in your profile, and the dbt-iomete default described below, then also apply to every other client of that compute cluster. In this case, run dbt on a separate compute cluster.

#### Collecting Query Results

IOMETE compute clusters turn on `spark.sql.thriftServer.incrementalCollect` by default. dbt-iomete turns it off for its own sessions, so that runtime errors raised by `SELECT` statements in hooks cause the model to fail. As a result, the driver collects the whole result of a query at once.

If a macro fetches a very large result with `run_query` and reaches the `spark.driver.maxResultSize` limit, you can turn the setting back on:

```yaml title="~/.dbt/profiles.yml"
      server_side_parameters:
        spark.sql.thriftServer.incrementalCollect: "true"
```

With the setting turned on, runtime errors raised by `SELECT` statements in hooks, such as `select raise_error('...')`, can be silently ignored.

### Connection Retries and Timeouts

If dbt cannot open a connection, it tries again up to `connect_retries` times and waits `connect_timeout` seconds between attempts. By default, `connect_retries` is `0`, so dbt does not retry.

dbt retries only some errors:

| Problem | Retried |
| --- | --- |
| The compute cluster is not ready, for example still starting (HTTP 502, 503, or 504) | Yes |
| The compute cluster does not answer | Yes |
| The login was rejected (HTTP 401 or 403), the compute cluster was not found (HTTP 404), or any other HTTP error | No |
| Most other errors, such as a hostname that cannot be resolved | Only with `retry_all: true` |
| Any error after the compute cluster has accepted the connection | No, because another attempt could leave extra sessions open |

In versions before 1.12.1, dbt never retried an HTTP error, so a run failed immediately if the compute cluster was still starting.

`request_timeout` and `fetch_timeout` prevent dbt from waiting indefinitely when the compute cluster stops responding, for example after a network drop. If a timeout is reached during a query, the model fails with an error that names the setting to increase.

- **Long queries are not affected**: dbt starts each query in the background and checks on it until it finishes, so each request normally gets an answer within seconds.
- **Only time without any data counts**: An answer that is still arriving is never cut off.
- **`fetch_timeout` has a higher default**: With `spark.sql.thriftServer.incrementalCollect` turned on, Spark runs a `SELECT` while dbt fetches its results, so a single fetch can take as long as the whole query.

## Column Name Case Sensitivity

By default, dbt treats `amount` and `AMOUNT` as the same column, as Spark does. If you change only the case of a column name in an incremental model or a snapshot, the existing column keeps its data and continues to receive values. Names in a seed's `column_types` match the CSV header in the same way.

To treat them as two different columns, set `spark.sql.caseSensitive` to `true` in your profile. For an existing project, first read [Changing Case Sensitivity on an Existing Project](#changing-case-sensitivity-on-an-existing-project), because this change can cause data loss.

```yaml title="~/.dbt/profiles.yml"
      server_side_parameters:
        spark.sql.caseSensitive: "true"
```

dbt then handles a change of case like any other rename. For example, when the table has `amount` and your model now returns `AMOUNT`:

| Where | What happens |
| --- | --- |
| `on_schema_change: ignore` or `fail` | The run fails and the table stays as it is. |
| `on_schema_change: append_new_columns` | `AMOUNT` is added. `amount` stays, with `NULL` for new rows. |
| `on_schema_change: sync_all_columns` | `AMOUNT` is added, and `amount` is dropped with its data. |
| Snapshots | `AMOUNT` is added. `amount` stays, with `NULL` for new rows. |

With `true`, also write column names in your dbt configuration in the exact case of the column. The result of a different case depends on the setting:

| Setting | If the case is different |
| --- | --- |
| `check_cols` and `merge_update_columns` | The run fails. |
| `column_types` for seeds | dbt shows a warning and ignores the name, so a value such as `00123` can load as `123`. |
| `merge_exclude_columns` | No effect, because this setting always ignores case. |

### Changing Case Sensitivity on an Existing Project

:::danger
Changing `spark.sql.caseSensitive` to `true` on an existing project can cause data loss. Before you change it, make sure that every model returns its columns in the same case as its table, because dbt does not warn you about a difference. If the case of a column differs, the next run can:

- drop the column and its data, if the model uses `sync_all_columns`
- add duplicate rows, if the column is the `unique_key`
- write rows to a different partition, if the column is a partition column

The same risk applies when you upgrade from 1.12.0 or earlier with this setting already in `server_side_parameters`, because those versions ignored it.
:::

Before you change the setting back to `false`, check for tables that have both `amount` and `AMOUNT`. Spark can no longer tell the two columns apart, so queries on either name fail.

### Scope and Limits of Case Sensitivity

- Set the value in your profile rather than in a hook, because dbt reads it from its Spark session only once per command. A value in the compute cluster's Spark config also counts, unless your profile overrides it.
- dbt itself applies the setting to column names only. Spark also uses it to look up temporary views and some tables, so write the names of tables, views, and schemas in their exact case too.
- Changing the case of a field inside a struct always counts as a type change.
- dbt packages may not follow the setting.

## Compute Sizing

dbt does not need a large driver. We recommend one with at least **4 GiB** of memory, so the default `driver-small` [node type](/user-guide/node-types/default-node-types) is a good place to start. Anything smaller can run out of memory partway through a run.

We have tested this with projects of up to 100 models. If yours is larger, or if several dbt runs or other users share the same compute cluster, go one size up. Executors depend on how much data your models process, and [Node Type Sizing](/user-guide/node-types/node-type-sizing) can help you choose them.

If you are on an older version, there are two more things to do:

- **IOMETE 4.1.0 or earlier**: set `spark.driver.memoryOverheadFactor` to `0.4` in the compute cluster's Spark config, so the driver has enough memory outside the Java heap.
- **dbt-iomete 1.8.2 to 1.12.0**: upgrade the adapter, because newer versions put much less load on the driver when a run starts.

## Model Settings

Set model configuration in a model's `config()` block or under `models` in `dbt_project.yml`.

| Setting | Available Since | Applies to | Default | Description |
| --- | --- | --- | --- | --- |
| `materialized` | 1.0.0 | SQL and Python models | `view` | Materialization type. IOMETE supports `view`, `table`, and `incremental` for SQL models, and `table` and `incremental` for Python models. Because the default is `view`, set this explicitly in every Python model. |
| `file_format` | 1.0.0 | SQL tables and incremental models | `iceberg` | Spark table provider. Incremental models require `iceberg`. |
| `location_root` | 1.0.0 | SQL tables | — | Root storage location. The adapter appends the model alias to this path. |
| `partition_by` | 1.0.0 | SQL tables and incremental models | — | Column name or list of columns used to partition the table. |
| `clustered_by` | 1.0.0 | SQL tables | — | Column name or list of columns used to cluster the table. Set `buckets` with it. |
| `buckets` | 1.0.0 | SQL tables | — | Number of buckets used with `clustered_by`. The adapter emits the clustering clause only when both settings are present. |
| `options` | 1.0.0 | SQL tables | — | Mapping of Spark data source option names to values. |
| `tblproperties` | 1.7.9 | SQL tables, views, snapshots, and seeds | — | Mapping of Spark table property names to values, applied when the relation is created. |
| `persist_docs` | 1.0.0 | Tables and views | — | Persists relation descriptions and, for Iceberg tables, column descriptions. |

If `persist_docs` covers columns and you describe a column that the table does not have, dbt skips the description and shows a warning. dbt does not check fields inside a struct, so describing a field that does not exist still fails the run, after the data is written.

This example creates a partitioned Iceberg table with table properties:

```sql title="models/events.sql"
{{
  config(
    materialized='table',
    file_format='iceberg',
    partition_by=['event_date'],
    tblproperties={
      'write.format.default': 'parquet'
    }
  )
}}

select *
from raw.events
```

## Incremental Model Settings

Incremental models support the following additional settings. See [Incremental Models](./dbt-incremental-models.md) for behavior, constraints, and examples.

| Setting | Available Since | Default | Description |
| --- | --- | --- | --- |
| `incremental_strategy` | 1.0.0 | `merge` | `merge` and `append` are available from 1.0.0; `delete+insert` and `insert_overwrite` are available from 1.8.3. |
| `unique_key` | 1.0.0 | — | Column name or list of columns that identifies target rows for `merge` or `delete+insert`. Lists containing multiple columns are available from 1.7.7. Without a key, both strategies insert every source row. |
| `on_schema_change` | 1.0.0 | `ignore` | Controls how dbt handles source and target column differences. Supports `ignore`, `fail`, `append_new_columns`, and `sync_all_columns`. |
| `incremental_predicates` | 1.7.9 | — | List of predicates that limits target rows considered by `merge` or deleted by `delete+insert`. `predicates` is an alias. |
| `merge_update_columns` | 1.0.0 | All columns | List of columns to update when a row matches. |
| `merge_exclude_columns` | 1.7.7 | — | List of columns to exclude from matched-row updates. Do not combine this with `merge_update_columns`. |

## Python Model Settings

Python models run through an existing IOMETE Spark job and always write Iceberg tables. SQL-only table settings such as `location_root`, `clustered_by`, and `options` do not apply.

| Setting | Available Since | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `spark_job_id` | 1.7.1 | Yes | — | ID of the IOMETE Spark job used to run the compiled Python model. |
| `spark_job_overrides` | 1.7.1 | No | `{}` | Per-run overrides containing `arguments`, `envVars`, or `sparkConf`. |

Replace `YOUR_SPARK_JOB_ID` with the ID of an existing IOMETE Spark job:

```python title="models/my_python_model.py"
def model(dbt, spark):
    dbt.config(
        materialized="table",
        spark_job_id="YOUR_SPARK_JOB_ID",
        spark_job_overrides={
            "arguments": ["--environment", "production"],
            "envVars": {"LOG_LEVEL": "INFO"},
            "sparkConf": {"spark.sql.shuffle.partitions": "200"},
        },
    )

    return dbt.ref("source_model")
```
