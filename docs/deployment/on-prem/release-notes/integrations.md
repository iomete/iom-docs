---
title: Integration Release Notes
sidebar_label: Integrations
description: Release notes for IOMETE integrations, including dbt-iomete, the IOMETE Airflow Plugin, the IOMETE Tableau connector, the IOMETE Power BI connector, and the Arrow Flight SQL ODBC and JDBC drivers.
last_update:
  date: 12/18/2026
  author: Abhishek Pathania
---

import { Release, NewFeatures, Improvements, BugFixes, BreakingChanges } from '@site/src/components/Release';

IOMETE integrations and drivers are released independently from the IOMETE platform. Check this page before upgrading one, especially if your environment pins package versions.

## Latest Versions

| Integration | Package | Version | Compatibility | Guide | Source |
| --- | --- | --- | --- | --- | --- |
| dbt | [`dbt-iomete`](https://pypi.org/project/dbt-iomete/) | 1.12.0 | dbt Core 1.12.x; Python 3.10–3.12 | [Open](../../../integrations/dbt/getting-started-with-iomete-dbt.md) | [GitHub](https://github.com/iomete/iomete-integrations/tree/main/dbt-iomete) |
| Airflow | [`iomete-airflow-plugin`](https://pypi.org/project/iomete-airflow-plugin/) | 4.0.1 | Airflow `>=3.3.0,<4.0.0`; Python 3.11–3.13 | [Open](../../../integrations/airflow/getting-started.mdx) | [GitHub](https://github.com/iomete/iomete-integrations/tree/main/iomete-airflow-plugin) |
| Tableau | [`tableau-connector`](https://github.com/iomete/iomete-integrations/releases?q=tableau-connector) | 0.1.0 | Tableau Desktop and Server 2024.2 and later | [Open](../../../integrations/bi/tableau/arrow-flight.md) | [GitHub](https://github.com/iomete/iomete-integrations/tree/main/tableau-connector) |
| Power BI and Arrow Flight SQL ODBC | [`iomete-odbc-connector`](https://github.com/iomete/iomete-artifacts) | 24.0.0-iomete.3 | Power BI Desktop and on-premises data gateway on Windows x64 | [Open](../../../integrations/bi/power-bi/arrow-flight.md) | Closed source |
| Arrow Flight SQL JDBC | [`flight-sql-jdbc-driver`](https://github.com/iomete/iomete-artifacts) | 19.0.0-iomete.12 | Java 11 or later; Spark `4.2.1-v2` or later (`3.5.9-v2` on Spark 3.5); Tableau Desktop and Server 2024.2 or later | [Open](/user-guide/driver/arrow-flight-jdbc-driver) | Closed source |

---

## Recent Releases

<Release name="Arrow Flight SQL JDBC Driver" version="19.0.0-iomete.12" date="TBD">
  <BugFixes>
    - **Setting timestamp parameters with `setObject`**: Fixed `setObject` failing on a timestamp parameter. `setObject` with a target type (`Types.TIMESTAMP`, `Types.TIMESTAMP_WITH_TIMEZONE`) and `setObject` with a `LocalDateTime`, `Instant`, `OffsetDateTime` or `ZonedDateTime` now work, and `setObject` with a target type and a scale no longer binds NULL. For a timestamp column without a time zone, pass a `Timestamp` or `LocalDateTime`: an `Instant`, `OffsetDateTime` or `ZonedDateTime` has no single local time there, so the driver refuses it with a clear error.
    - **Session time zones given as an offset**: Fixed timestamps with a time zone being shown in UTC when the session time zone is an offset such as `+08:00` (set with `SET TIME ZONE '+08:00'` on Spark or `SET time_zone = '+08:00'` on Doris). `getString` and `getObject` with `LocalDateTime`, `OffsetDateTime` or `ZonedDateTime` now show the +08:00 local time. `getTimestamp` was already correct, and region names such as `Asia/Shanghai` read as before.
  </BugFixes>

  <BreakingChanges>
    - **Spark `4.2.1-v2` or later required for timestamp parameters**: On a Spark compute cluster, upgrade Spark to `4.2.1-v2` or later (`3.5.9-v2` or later on Spark 3.5) before this driver. With earlier Spark versions, a timestamp parameter anywhere except a plain `INSERT ... VALUES (?, ...)` is read 1000 times too large: `WHERE col = ?` matches no rows, range filters match the wrong rows (also in `DELETE` and `UPDATE`), and a multi-row `INSERT` or an `UPDATE` stores a wrong value. Doris is not affected.
    - **Different values with an offset session time zone**: `getString` and `getObject` with `LocalDateTime`, `OffsetDateTime` or `ZonedDateTime` now return the session's local time instead of UTC. If you adjusted for the old UTC value, remove that adjustment when you upgrade.
  </BreakingChanges>
</Release>

<Release name="IOMETE Airflow Plugin" version="4.0.1" date="December 18, 2026">
  <Improvements>
    - **Security update**: Raised the `opentelemetry-api` dependency floor to 1.45.2 (CVE-2026-126360). Upgrade with `pip install "iomete-airflow-plugin>=4.0.1"`. If a constraints file pins `opentelemetry-api` below 1.45.2, raise that pin first; otherwise pip keeps 4.0.0 and the vulnerable version.
  </Improvements>
</Release>

<Release name="Arrow Flight SQL JDBC Driver" version="19.0.0-iomete.11" date="November 30, 2026">
  <BugFixes>
    - **Timestamps with a time zone**: Fixed timestamp values with a time zone being shifted when the client is not in UTC. Values written with `setTimestamp` were stored off by the client's UTC offset, so `WHERE col = ?` could miss the row. Values read with `getTimestamp` or `getObject` were off too. For example, in a client running in UTC+8, `setTimestamp` with `2024-03-01 09:00:00` (01:00 UTC) stored 09:00 UTC, 8 hours late, and `getTimestamp` on a stored 01:00 UTC returned `2024-02-29 17:00:00` instead of `2024-03-01 09:00:00`. The driver now keeps the exact time in any time zone. Timestamps without a time zone are unchanged.
  </BugFixes>

  <BreakingChanges>
    - **Different values outside UTC**: Clients not in UTC, including Tableau, now see the correct values, which differ from what earlier drivers showed. If you adjusted for the old offset in queries, reports or code, remove that adjustment when you upgrade.
    - **Spark `4.2.1-v2` or later required for parameters on `TIMESTAMP` columns**: On a Spark compute cluster, a timestamp parameter on a `TIMESTAMP` column needs Spark `4.2.1-v2` or later (`3.5.9-v2` or later on Spark 3.5). With earlier Spark versions, such a parameter anywhere except a plain `INSERT ... VALUES (?, ...)` is read 1000 times too large: `WHERE col = ?` matches no rows, range filters match the wrong rows (also in `DELETE` and `UPDATE`), and a multi-row `INSERT` or an `UPDATE` stores a wrong value. `TIMESTAMP_NTZ` columns and Doris are not affected.
  </BreakingChanges>
</Release>

<Release name="Arrow Flight SQL JDBC Driver" version="19.0.0-iomete.10" date="November 23, 2026">
  <BugFixes>
    - **Closed connections freed on the server**: Fixed closing a JDBC connection leaving its server session open until the session expired. With frequent reconnects, these sessions could fill the per-user session limit, and new connections were rejected with "Maximum number of concurrent sessions". The driver now ends the session when a connection closes. Requires Spark `4.2.1-v1` or later (`3.5.9-v1` or later on Spark 3.5) on the compute cluster; on earlier versions, sessions still close only when they expire.
  </BugFixes>
</Release>

<Release name="Arrow Flight SQL JDBC Driver" version="19.0.0-iomete.9" date="November 17, 2026">
  <BugFixes>
    - **String column lengths in Oracle Analytics Server**: Fixed `defaultStringColumnLength` being ignored when Oracle Analytics Server imports tables, which created Spark `STRING` columns as `VARCHAR(20)` or `VARCHAR(65536)` instead of the configured length. The property now also applies to `DatabaseMetaData.getColumns`. Requires Spark `4.1.3-v2` or later on the compute cluster; on earlier versions, imported `STRING` columns stay `VARCHAR(20)`. See [Default String Column Length](/user-guide/driver/arrow-flight-jdbc-driver#default-string-column-length).
  </BugFixes>
</Release>

<Release name="dbt-iomete" version="1.12.0" date="November 5, 2026">
  <NewFeatures>
    - **Snapshot configurations from dbt 1.9**: Added support for the snapshot configurations introduced in dbt 1.9. Use `snapshot_meta_column_names` to rename the `dbt_` metadata columns, `dbt_valid_to_current` to give current records a fixed `dbt_valid_to` value instead of `NULL`, `hard_deletes: new_record` to add a row marked as deleted when a record disappears from the source, and a list `unique_key` to identify a record by several columns.
  </NewFeatures>

  <Improvements>
    - **dbt Core 1.12 support**: Upgraded the adapter from dbt Core 1.8 to 1.12, with minimum versions of `dbt-adapters` 1.24.5 and `dbt-common` 1.37.5.
    - **protobuf 6**: Upgraded the pinned `protobuf` version from 5.29.6 to 6.33.6, the 6.x line that dbt Core 1.12 requires.
  </Improvements>

  <BreakingChanges>
    - **dbt Core 1.12 required**: Installing this version upgrades dbt Core to 1.12.x. Review dbt's upgrade guides for versions 1.9 through 1.12 before upgrading, as later dbt versions change behavior and deprecate some project configurations.
    - **Python 3.9 support removed**: Raised the minimum Python version to 3.10, because dbt Core 1.12 does not support Python 3.9. Upgrade to Python 3.10–3.12 first, or pin `dbt-iomete>=1.8.3,<1.9` to stay on the 1.8 line.
  </BreakingChanges>
</Release>

<Release name="IOMETE Airflow Plugin" version="4.0.0" date="November 2, 2026">
  <Improvements>
    - **Status polling**: Changed job status checks to retry network errors, HTTP 429, and HTTP 5xx responses. The task fails after five consecutive failed checks; other HTTP 4xx responses still fail it immediately. See [Job Run States](../../../integrations/airflow/operator-reference.md#job-run-states).
    - **Security update**: Raised the dependency floors to `certifi` 2026.10.19 (GHSA-6q48-6c7w-9gw2), `dnspython` 2.9.0 (CVE-2026-114605), `urllib3` 2.8.0, and `python-multipart` 0.0.31.
  </Improvements>

  <BugFixes>
    - **Job run states**: Fixed tasks failing with a `ValueError` when IOMETE reported a state the plugin did not recognize, such as `ORCHESTRATOR_ENQUEUED` or `PENDING_RERUN`. The operator now handles every IOMETE job run state and treats `SUBMISSION_FAILED` as a failure.
  </BugFixes>

  <BreakingChanges>
    - **Airflow 2 support removed**: Raised the minimum Airflow version from 2.10.5 to 3.3.0. On Airflow 3.0–3.2, upgrade Airflow before upgrading the plugin. On Airflow 2.10.5 or later, pin `iomete-airflow-plugin>=3.1.0,<4` to stay on the 3.x line.
    - **Python 3.10 support removed**: Raised the minimum Python version to 3.11, because the patched `dnspython` requires it.
  </BreakingChanges>
</Release>

<Release name="Arrow Flight SQL JDBC Driver" version="19.0.0-iomete.8" date="October 20, 2026">
  <BugFixes>
    - **Decimal columns in CSV imports**: Fixed `setDouble` on a `DECIMAL` parameter failing with "Binding value of type DOUBLE is not yet supported for expected Arrow type Decimal(38, 3, 128)". This affected tools that read a numeric column as a double, including DBeaver's CSV import, which could not write to any decimal column. The driver now converts `double`, `float` and whole-number values to the column's decimal type, rounding half up to its scale. `setBigDecimal` also accepts a value scaled differently from the column.
  </BugFixes>
</Release>

<Release name="Power BI Connector and ODBC Driver" version="24.0.0-iomete.3" date="October 19, 2026">
  <BugFixes>
    - **Connecting to IOMETE 4.0 and later**: Fixed DSN **Test Connection**, queries, and Power BI refreshes failing with "No client transport implementation for arrow-flight-reuse-connection" on IOMETE 4.0 and later, where Arrow Flight traffic goes through the Spark proxy server by default. The driver now reads results over the connection it already has open. If you turned off `features.sparkProxyForArrowFlight` to work around this error, you can turn it back on after upgrading. See [Troubleshooting](../../../integrations/bi/power-bi/arrow-flight.md#connection-fails-with-no-client-transport-implementation-for-arrow-flight-reuse-connection).
  </BugFixes>
</Release>

<Release name="Power BI Connector and ODBC Driver" version="24.0.0-iomete.2" date="October 3, 2026">
  <BugFixes>
    - **On-premises data gateway**: Fixed saving credentials for an IOMETE data source in the on-premises data gateway, which always failed with "3 arguments were passed to a function that expects 4". You can now refresh published reports through a gateway. Power BI Desktop was not affected. See [Refreshing Through an On-premises Data Gateway](../../../integrations/bi/power-bi/arrow-flight.md#refreshing-through-an-on-premises-data-gateway).
    - **Certificate Path**: Made **Certificate Path** optional and fixed it being ignored. Leave it blank to trust the Windows certificate store, or enter the path to a PEM file to trust only the certificates in that file. Earlier versions always used the Windows certificate store. See [Trusting the Server Certificate](../../../integrations/bi/power-bi/arrow-flight.md#trusting-the-server-certificate).
  </BugFixes>

  <BreakingChanges>
    - **Saved credentials and gateway connections**: Changed the connector's data source path. After upgrading, re-enter saved credentials in Power BI Desktop and recreate gateway connections. A **Certificate Path** set in a report must point to a readable PEM file on every machine that refreshes it, including every gateway node. See [Upgrading From an Earlier Connector Version](../../../integrations/bi/power-bi/arrow-flight.md#upgrading-from-an-earlier-connector-version).
  </BreakingChanges>
</Release>

<Release name="Arrow Flight SQL JDBC Driver" version="19.0.0-iomete.7" date="October 6, 2026">
  <BugFixes>
    - **Empty string columns in BI Publisher**: Added the `defaultStringColumnLength` connection property for tools that size string columns from JDBC metadata. Spark `STRING` columns have no declared length, so `ResultSetMetaData` reported a precision and display size of `0`, and Oracle BI Publisher rendered those columns empty. Set `defaultStringColumnLength` to a positive integer to report that length for string columns the server sends without one. The property is opt-in, a length sent by the server always takes precedence, and `DatabaseMetaData.getColumns` is unchanged. See [Default String Column Length](/user-guide/driver/arrow-flight-jdbc-driver#default-string-column-length).
  </BugFixes>
</Release>

<Release name="Arrow Flight SQL JDBC Driver" version="19.0.0-iomete.6" date="September 23, 2026">
  <BugFixes>
    - **Timestamps bound to `DATE` parameters**: Fixed `setTimestamp` on a `DATE` parameter failing with "Binding value of type JAVA_SQL_TIMESTAMP is not yet supported for expected Arrow type Date(DAY)". This affected BI tools that send date-range report prompts as timestamps. The driver now binds `java.sql.Timestamp` and `java.util.Date` values to the calendar day they fall on, including dates before 1970.
    - **Executing parameterized queries**: Fixed parameterized prepared statements failing on execution when the server acknowledged the bound parameters without returning a statement handle. The driver now keeps using the original handle.
    - **Date parameters on millisecond date columns**: Fixed date parameters bound to `Date(MILLISECOND)` columns landing on the wrong date.
    - **Parameter binding errors**: Included the underlying conversion error as the cause when parameter binding fails, so the error shows why the value was rejected.
  </BugFixes>
</Release>

<Release name="Arrow Flight SQL JDBC Driver" version="19.0.0-iomete.5" date="September 17, 2026">
  <BugFixes>
    - **JDBC escape syntax**: Fixed queries written in JDBC escape syntax failing with `PARSE_SYNTAX_ERROR`. This affected Oracle BI and other tools that rely on the driver to rewrite escape clauses. The driver now translates them before sending the query: `{d '...'}`, `{t '...'}`, and `{ts '...'}` become `DATE`, `TIME`, and `TIMESTAMP` literals, `{escape '...'}` becomes `ESCAPE '...'`, `{call ...}` becomes `CALL ...`, and `{fn ...}` and `{oj ...}` are unwrapped. Escape-like text inside string literals and comments is left unchanged, and the driver sends any clause it does not recognize as written.
    - **`setEscapeProcessing` on prepared statements**: Fixed `PreparedStatement.setEscapeProcessing` throwing an unsupported-operation error. Escape translation is always on, so the driver accepts and ignores the call.
  </BugFixes>
</Release>

<Release name="Arrow Flight SQL JDBC Driver" version="19.0.0-iomete.4" date="September 14, 2026">
  <BugFixes>
    - **Pre-1970 timestamps**: Corrected timestamps before 1970 that include a time-of-day component, preventing affected dates from being reported one day late.
    - **Tableau timestamp precision**: Added `compatibilityMode=tableau`, which reports zoned timestamp columns as JDBC `TIMESTAMP` metadata so Tableau preserves fractional seconds. Timestamp values and metadata for other clients remain unchanged.
  </BugFixes>
</Release>

<Release name="Tableau Connector" version="0.1.0" date="September 14, 2026">
  <NewFeatures>
    - **Tableau over Arrow Flight SQL**: Added a signed `.taco` connector that adds an **IOMETE (Arrow Flight SQL)** dialog to Tableau Desktop and Server 2024.2 and later, on Windows, macOS, and Linux. See [Tableau (Arrow Flight)](../../../integrations/bi/tableau/arrow-flight.md).
    - **Spark-accurate calculations and filters**: Tuned the connector's SQL dialect and capabilities for Spark, so `CONTAINS` handles search terms containing regular-expression characters, numeric casts of a date return Tableau's date numbering, and boolean fields group and filter without failing the query.
    - **Certified against Tableau's test suite**: The connector passes all 926 tests in Tableau's Datasource Verification Tool (TDVT) suite, run against a live IOMETE compute cluster.
  </NewFeatures>
</Release>

<Release name="dbt-iomete" version="1.8.3" date="September 4, 2026">
  <NewFeatures>
    - **Loading duplicate unique keys**: Added the `delete+insert` incremental strategy for runs that can return several rows with the same `unique_key`. It removes matching target rows, then inserts the complete result from the current run. The delete and insert are separate operations, so if the insert fails, rerun the model or perform a full refresh to restore the deleted rows.
    - **Replacing Iceberg partitions**: Added the `insert_overwrite` incremental strategy for runs that return the complete contents of the partitions they update. Only partitions present in the current result are replaced. Without `partition_by`, the strategy replaces the whole table in one atomic operation. See [Incremental Models](../../../integrations/dbt/dbt-incremental-models.md) for configuration guidance.
  </NewFeatures>
</Release>

<Release name="dbt-iomete" version="1.8.2" date="August 25, 2026">
  <Improvements>
    - **Faster schema discovery**: Changed table and view metadata reads to come directly from Spark, which avoids schema-service failures and improves discovery in schemas with many relations.
    - **Separate metadata concurrency**: Added `list_relations_threads` to control how many relations dbt inspects at once without increasing the `threads` used to build models. The default is `100`; lower it if metadata discovery puts too much load on your data plane.
    - **Configuration cleanup**: Removed the `IOMETE_DBT_SCHEMA_TIMEOUT_SECONDS` setting. Delete it from your environment after upgrading.
  </Improvements>
</Release>

<Release name="Arrow Flight SQL JDBC Driver" version="19.0.0-iomete.3" date="July 22, 2026">
  <Improvements>
    - **Catalog scoping for BI tools**: Added opt-in catalog filtering for clients that use two-part table names. Set `compatibilityMode=oracle` or `catalogFilterEnabled=true`, then provide the catalog through `schema`.
    - **Actionable query errors**: Moved the server error, SQL statement, and compute cluster name into the top-level `SQLException`. Set `enrichErrorMessages=false` to retain the previous error format.
  </Improvements>

  <BugFixes>
    - **Empty result metadata**: Preserved column metadata when a query or metadata call returns no rows, so JDBC clients can still resolve columns by name.
  </BugFixes>
</Release>

<Release name="dbt-iomete" version="1.8.1" date="June 25, 2026">
  <BugFixes>
    - **Metadata requests for large catalogs**: Increased the schema-service timeout from 10 to 120 seconds to prevent timeouts while loading large catalogs. You could override it with `IOMETE_DBT_SCHEMA_TIMEOUT_SECONDS`; version 1.8.2 later removed the need for this setting.
  </BugFixes>
</Release>

<Release name="dbt-iomete" version="1.8.0" date="June 25, 2026">
  <Improvements>
    - **dbt Core 1.8 support**: Added compatibility with the dbt Core 1.8 release line.
    - **Security update**: Upgraded protobuf to 5.29.6 to address CVE-2026-0994.
  </Improvements>

  <BreakingChanges>
    - **Python 3.7 and 3.8 support removed**: Removed support for Python 3.7 and 3.8. Upgrade to Python 3.9–3.12 before installing this version.
  </BreakingChanges>
</Release>

<Release name="IOMETE Airflow Plugin" version="3.1.0" date="June 22, 2026">
  <NewFeatures>
    - **Airflow 2 support**: Added support for Airflow 2.10.5 alongside Airflow 3.x versions below 4.0.0.
    - **Python 3.13 support**: Extended the supported Python range to 3.10–3.13.
  </NewFeatures>

  <Improvements>
    - **Airflow-version compatibility**: Changed web component loading so the plugin registers them only when the installed Airflow version supports them.
  </Improvements>
</Release>

<Release name="IOMETE Airflow Plugin" version="3.0.1" date="June 15, 2026">
  <Improvements>
    - **Security update**: Raised the `requests` floor to 2.33.0 so installations receive the patched dependency.
  </Improvements>
</Release>

<Release name="Power BI Connector and ODBC Driver" version="24.0.0-iomete.1" date="June 5, 2026">
  <NewFeatures>
    - **Arrow Flight SQL ODBC driver on Apache Arrow 24.0.0**: Released the IOMETE build of the Apache Arrow Flight SQL ODBC driver for Windows x64. The driver still registers as `Arrow Flight Odbc IOMETE`, so existing DSNs keep working after the upgrade.
    - **Versioned Power BI connector**: Released `IOMETEConnector.mez` together with the driver under the same version, both in `iomete-odbc-connector.zip`. The connector adds an **IOMETE Arrow Flight Connector** data source to Power BI Desktop with Import and DirectQuery support. See [Power BI (Arrow Flight)](../../../integrations/bi/power-bi/arrow-flight.md).
    - **Signed bundle**: Signed `iomete-odbc-connector.zip` with the IOMETE Enterprise GPG key. Verify it against `iomete-odbc-connector.zip.asc` with `iomete_enterprise_public_key.asc`.
  </NewFeatures>
</Release>

<Release name="IOMETE Airflow Plugin" version="3.0.0" date="June 4, 2026">
  <NewFeatures>
    - **Multiple IOMETE environments**: Added per-task `host`, `domain`, and token parameters to `IometeOperator`, so one Airflow instance can run jobs against different IOMETE environments.
    - **Safer token lookup**: Added `access_token_variable`, which resolves a token from an Airflow Variable only when the task runs. The token stays out of DAG code and Airflow's rendered template fields.
  </NewFeatures>

  <BreakingChanges>
    - **Task-level connection settings required**: Removed support for global IOMETE Airflow Variables and `variable_prefix`. Pass `host`, `domain`, and either `access_token` or `access_token_variable` to each task. Follow [Migrating from 2.x](../../../integrations/airflow/getting-started.mdx#migrating-from-2x) before upgrading.
  </BreakingChanges>
</Release>

<Release name="IOMETE Airflow Plugin" version="2.0.2" date="May 28, 2026">
  <Improvements>
    - **Security updates**: Added minimum patched versions for `urllib3`, `idna`, `Mako`, and `python-multipart`. Reinstall or upgrade the plugin to receive these dependency versions.
  </Improvements>
</Release>

<Release name="IOMETE Airflow Plugin" version="2.0.1" date="May 28, 2026">
  <Improvements>
    - **Airflow security updates**: Raised the minimum Airflow version from 3.2.0 to 3.2.1 to include upstream security fixes.
  </Improvements>
</Release>

<Release name="Arrow Flight SQL JDBC Driver" version="17.0.0-iomete.1" date="May 22, 2026">
  <NewFeatures>
    - **Java 8 compatibility**: Added a Java 8 build with HTTP CONNECT proxy support, connection-level query timeouts, named parameters, and catalog selection through JDBC session options.
  </NewFeatures>
</Release>

<Release name="Arrow Flight SQL JDBC Driver" version="19.0.0-iomete.2" date="May 14, 2026">
  <NewFeatures>
    - **Connection-level query timeout**: Added the `queryTimeout` connection property, which applies a default timeout to every statement on the connection.
    - **Named parameters**: Added `:name` parameters to prepared statements as an alternative to positional `?` markers.
  </NewFeatures>
</Release>

<Release name="Arrow Flight SQL JDBC Driver" version="19.0.0-iomete.1" date="May 14, 2026">
  <NewFeatures>
    - **HTTP CONNECT proxy support**: Added automatic JVM proxy detection and connection-specific proxy settings for routing Arrow Flight traffic through enterprise HTTP proxies.
  </NewFeatures>
</Release>

<Release name="IOMETE Airflow Plugin" version="2.0.0" date="February 25, 2026">
  <NewFeatures>
    - **Domain-aware connections**: Added the IOMETE domain to each request, allowing jobs to run in the selected domain.
  </NewFeatures>

  <Improvements>
    - **IOMETE SDK 3 support**: Upgraded the plugin to IOMETE SDK 3.1 or later.
    - **More reliable job startup**: Added a short wait after submitting a job before requesting its status, reducing failures while the run is being created.
  </Improvements>

  <BreakingChanges>
    - **Updated runtime requirements**: Raised the requirements to Python 3.10–3.12 and Airflow 3.1.6 or later.
  </BreakingChanges>
</Release>

<Release name="dbt-iomete" version="1.7.9" date="May 9, 2025">
  <NewFeatures>
    - **Setting Iceberg table properties**: Added `tblproperties` to model configuration, applying table properties when dbt creates a relation.
    - **Reducing merge scans**: Added `incremental_predicates` to limit the target rows scanned during an incremental merge.
  </NewFeatures>

  <BugFixes>
    - **Removing model columns**: Fixed `merge` and `append` runs so they handle columns removed from a model.
  </BugFixes>
</Release>

<Release name="dbt-iomete" version="1.7.8" date="May 6, 2025">
  <BugFixes>
    - **dbt-common compatibility**: Fixed failures caused by the dbt-common package not being found.
  </BugFixes>
</Release>

<Release name="dbt-iomete" version="1.7.7" date="May 5, 2025">
  <NewFeatures>
    - **Composite unique keys**: Added support for using several columns together as a `unique_key` in incremental models.
  </NewFeatures>

  <BugFixes>
    - **Snapshots outside the default catalog**: Fixed snapshots whose target is in another catalog.
  </BugFixes>
</Release>

<Release name="dbt-iomete" version="1.7.6" date="April 30, 2025">
  <BugFixes>
    - **Synchronizing incremental schemas**: Fixed incremental models using `on_schema_change: sync_all_columns`.
  </BugFixes>
</Release>

<Release name="dbt-iomete" version="1.7.5" date="March 10, 2025">
  <BugFixes>
    - **Correct relation types**: Fixed relation detection so views are identified as views instead of tables.
    - **Accurate run results**: Fixed run reporting so a failed model is no longer reported as successful.
  </BugFixes>
</Release>

<Release name="dbt-iomete" version="1.7.4" date="January 22, 2025">
  <NewFeatures>
    - **Domains and multiple catalogs**: Added support for connecting a dbt project to an IOMETE domain and creating models outside the default catalog.
  </NewFeatures>

  <BugFixes>
    - **Creating incremental tables**: Fixed the first run of a new incremental model.
  </BugFixes>
</Release>
