---
title: IOMETE Release Notes
sidebar_label: Platform
description: Get latest release notes for IOMETE. Learn about new features, enhancements, and bug fixes in each release.
last_update:
  date: 12/18/2026
  author: Shashank Chaudhary
---

import Img from '@site/src/components/Img';
import GridBox from '@site/src/components/GridBox';
import Mailer from '@site/src/components/Mailer';
import { Release, NewFeatures, Improvements, BugFixes, ReleaseDescription, Deprecations, BreakingChanges } from '@site/src/components/Release';

<Mailer/>

<Release version="4.2.0" date="TBD">
  <BreakingChanges>
    - **Private Domains Need Their Prerequisites**: With `features.privateDomains.enabled: true`, an install or upgrade now stops and names the value to change unless `internalAuth.mode` is `enforce`, `networkPolicies.controlPlane.enabled` is `true`, the restricted Kubernetes identities for Spark workloads are on, data access audit and the internal event stream are on with at least one replica, and every configured Spark version is `4.2.1-v2`, `3.5.9-v2`, or later. All but the first two are in place by default. Private-domain computes, Spark jobs and event streams that were started before the upgrade have to be restarted.
    - **Event Stream Settings Renamed**: The event stream's `papyrus` settings are now `handler` settings, so `services.eventStream.resources.papyrus` is now `services.eventStream.resources.handler`, and the same holds for `env.papyrus`, `papyrusImageVersion` and `services.cluster.eventStream.papyrus`. The loader's `resources.papyrusLoader`, `env.papyrusLoader` and `papyrusLoaderImageVersion` are now the `sink` names. An install or upgrade that still sets an old key stops with a message naming the new one.
    - **Spark 4.1.3 Is No Longer Offered**: Spark `4.1.3` is no longer in the list of offered versions; `4.2.1` and `3.5.9` stay. Move computes and Spark jobs that still use it to another version, or add it back in your settings. Jupyter notebooks no longer offer a Spark 4.1 kernel even if you add the version back.
    - **Local-Mode Spark in Jupyter**: Jupyter containers no longer ship a Java runtime or Spark jars, so a notebook can no longer start a local Spark session with `master("local[*]")`. Run the code against a compute instead.
    - **Enterprise Catalog File-Format Tables**: Avro, CSV, JSON, ORC, Parquet and text tables are no longer supported in an Enterprise Catalog, which is a preview feature. They are not listed and not readable, and creating one fails. Iceberg tables are unaffected.
    - **V2 Query Result Interval Columns**: In `GET /api/v2/domains/{domain}/sql/queries/{id}/result`, a day-time interval column, such as `SELECT end_ts - start_ts`, now has the column type `interval_day_time` instead of `bigint`, and a year-month interval column has `interval_year_month` instead of `interval`. Cell values do not change, and the V1 API is unaffected.
    - **Narrower Default Data Access on New Installs**: A new install now starts with two data security policies: `default` gives every user full access to `spark_catalog.default` only, and `iomete_system_db admin` gives the data plane admin user full access to `spark_catalog.iomete_system_db`. Reading, writing or creating any other `spark_catalog` database now needs a policy that an admin adds in **Data Security**, for the data plane admin user too. The same goes for work that runs as a user or service account: Spark jobs and marketplace jobs need a policy for their run-as user, and table maintenance for the service account set on its catalog, on every database they read or write. Until an admin adds one, jobs that create a database, such as MySQL Sync, fail, and an event stream refuses events for tables outside `default`. Streaming jobs that write outside `default` react differently: the Kafka streaming job stops with an error, the Debezium CDC job does not start because it cannot create its table, and the File Streaming job logs the error and goes on to the next files, so the files it could not write are never loaded, even after access is granted. An upgraded install keeps the policies it had. Before you narrow its `default` policy, add a policy for the run-as user of every streaming job that writes outside `default`: a running File Streaming or Debezium CDC job logs a failed write and goes on, so that data is lost.
  </BreakingChanges>

  <NewFeatures>
    - **Data Products** `BETA`: A private domain can publish a data product, a set of views over its own tables, and share it with other private domains.
      - **Turning It On**: Off by default, and offered only where private domains are on. Admins turn on the `dataProducts` rollout flag.
      - **Building One**: Owners create the product and build each view from the columns they pick out of a table in one of the domain's own catalogs.
      - **Sharing**: Owners share a product with other private domains, with an optional end date and a reason for the grant. The consumer domain's owners then choose which of their users and groups may read it.
      - **Reading One**: Readers see what is shared with their domain in the SQL editor's explorer, under a `data_products` catalog, and query it from their domain's computes and Spark jobs. A compute or job that is already running picks up a new grant or reader after a restart.
      - **Admin Oversight**: The Admin Portal lists every data product and the domains it is shared with, and an admin can revoke a domain's access there.
    - **Short-Lived Storage Keys for Private Domain Workloads**: Computes, Spark jobs, notebooks and event streams in a private domain no longer hold permanent storage keys. They are given short-lived keys that reach only that domain's own data, and each private domain's query results are kept in a folder of its own. Use Spark image `4.2.1-v2` or `3.5.9-v2` or later for full access to the domain's catalogs; custom image tags are allowed again.
    - **Spark Data Cache** `BETA`: A Spark compute can cache Iceberg table data on its executors' local disks, so repeated reads of the same tables do less object storage work. Off by default, turn on the `dataCache` rollout flag and then pick a cache volume on the compute form. It needs Spark image `4.2.1-v2` or later, and the console says so before you save.
    - **A Jupyter Kernel per Spark Version**: Jupyter containers now offer one notebook kernel per Spark version, chosen in the Launcher or with **Kernel → Change Kernel**, so Spark ML works on Spark 4 computes. A notebook saved with the old Python 3 kernel opens on the Spark 4.2 kernel. Notebooks now run pandas 2.3.3 rather than 3.1.2, because PySpark does not support pandas 3 yet.
    - **Domain Owner Role** `BETA`: With the `resourceGroupRoles` flag on, a predefined **Domain Owner** role gives domain owner permissions to the users and groups it is assigned to, alongside the owners named in **Settings → General Info**. Holders can manage resource groups and private-domain members and see every query in the domain. A service account that holds the role through a group does not become an owner. The flag is off by default.
    - **IOMETE License in the Chart**: The data plane chart now takes your IOMETE license through `license.value` or `license.existingSecret`. An install that sets neither still works but shows a warning after install and upgrade.
  </NewFeatures>

  <Improvements>
    - **Spark 4.2.1-v2 Is the Default**: New compute clusters and Spark jobs now default to the Spark image `4.2.1-v2`, up from `4.2.1-v1`. Existing computes and jobs keep the image they already use. See the [Spark release notes](./spark.md).
    - **Marketplace Jobs**: Job templates now deploy Data Compaction `1.2.17`, Catalog Sync `5.2.2` and Cleanup Untracked Table Folders `0.1.7`. Catalog Sync's catalog property exclusion rules, such as the default `iomete.governance.index=false`, now match in private and other domains alike, where they never matched before, and Data Compaction writes its run statistics through the event stream. Cleanup Untracked Table Folders now reads catalogs directly instead of through SQL, holds a folder until the same job has seen it unchanged for at least 72 hours, and deletes only the files it listed; deletion stays off by default, so run it in dry run mode. See the [Marketplace Jobs release notes](./marketplace-jobs.md).
    - **Secrets Encrypted at Rest**: Catalog storage keys, passwords and client secrets, Git access tokens, Jupyter container access tokens, and the LDAP, email and SSO credentials are now stored encrypted in the platform database, and SQL worksheets saved after the upgrade are encrypted in object storage, so a direct bucket read no longer returns readable SQL. The install must have `SECRET_ENCRYPTION_KEY` set, creating a Jupyter container fails without it, and the key has to be backed up, because a later release reads these only from the encrypted copy.
    - **Catalog Secret References**: A domain admin can point a Spark catalog's secret key, password, token or sensitive properties at a domain secret or at a key in Vault or OpenBao, so the catalog stores only the reference. The console shows and explains a reference it cannot read.
    - **System Tables**: `spark_catalog.iomete_system_db` is now created during installation, so audit events, data access audit records, Iceberg commit and scan reports and archived SQL Editor queries are kept from the first minutes of an install instead of being lost, and operators no longer create these tables by hand. On a new install, only the data plane admin user can query its tables until an admin grants access to others in **Data Security**, and the admin **Audit** page keeps working for Data Security and Audit managers. An upgraded install keeps its policies, and the `default` policy from earlier versions lets every user read, change and drop these tables, which hold other users' SQL text and audit records, so once your jobs have the policies they need, narrow that policy to the databases your users need and grant `iomete_system_db` only to those who should read it. The archive tables are now compacted and have their old snapshots removed once a day, so they stop growing without limit.
    - **Private Domain Catalogs**: A private domain's catalogs are served only to workloads running in that domain, and other domains see them as missing. A compute or Spark job in a private domain can read a global catalog granted to the domain but can no longer create, change, rename or drop tables, views or namespaces in it, nor place one outside its catalog's folder. Saving or granting a catalog whose storage folder overlaps a private domain's catalog, or putting a private domain's catalog in the platform's own bucket, is now refused with a clear message.
    - **Workload Service Account**: Every managed namespace now has a limited `iomete-workload-service-account` that private-domain notebooks and event streams run as, with no Kubernetes API token. If your administrator creates service accounts by hand, they have to create this one too.
    - **Spreading Platform Pods Across Nodes**: The gateway, core, identity, cluster, maintenance and app services can now each be spread across separate nodes and given a disruption budget, so a node drain takes one pod at a time instead of several together. Off by default; see the chart's values documentation for the settings to turn it on for each service.
    - **Timeouts and Clearer Errors**
      - The gateway now answers its own `502` and `504` on `/api` as JSON, so the console names the service that was slow or restarting and what to try, instead of showing a raw error page.
      - Opening a table whose storage is slow or whose credentials are broken now fails within a minute saying that storage was slow, and a Spark table read answers `424`, instead of hanging.
      - Testing or signing in against an LDAP server, or loading SAML metadata, now names the provider on a timeout. Log views name the log service and suggest a shorter time range, Vault, Git, email and Data Catalog search calls name the outside service, and storage and catalog connection tests fail within a minute.
      - Stopping a compute that is slow now says it is still stopping and to check again in a minute, and the Spark UI, timeline and metrics routes say that the Spark driver did not reply instead of never returning.
    - **Why a Compute or Job Run Is Waiting**: A compute or job run that cannot start, for example because the namespace quota is full, now shows why and what to do next, both in the list and on its detail page.
    - **Large Query Errors Through the Gateway**: An error from a Spark Connect or Arrow Flight query on a wide table, such as a missing column, now comes back within a second instead of hanging for about ten minutes and ending in a `502`.
    - **Browser Security Headers**: API responses now carry the standard browser security headers, and an API error for a malformed request names the field that is wrong.
    - **Compute Defaults**: A compute started after this release requests the node type's full memory for its driver pod, so the driver gets more memory outside the Java heap, and an idle driver returns unused heap to the node. A JDBC session idle for 30 minutes is now closed along with its temporary views and `SET` settings, so BI tools have to reconnect. Each of these can be changed in the domain's Spark settings.
    - **Spark Run Metrics Retention**: With run archival on, a finished run now keeps its metrics for 7 days from when archival saved them, about six days longer than Spark History alone. Set `services.cluster.sparkAppMetricRetention.days` to choose your own window, or `0` to keep them forever. Spill that could not be measured now shows **Not available** instead of `0 B`, and the streaming application page shows its metrics instead of zeros.
    - **Spark Job Run Logs**
      - The v2 log routes take an optional `lines` for the newest N lines and `maxLineLength` to cut very long lines, and `range` can now be left out, which returns the run's logs instead of an error.
      - Logs of a run that ended more than 30 days ago now answer `410` and say they are no longer available, instead of showing an empty log. A download whose pod is gone answers `404` with the reason.
      - Downloading a driver log now works where logs are kept in Splunk or Elasticsearch.
      - The v2 get-job and job-run routes take an optional `redact=true`, which masks Spark settings, environment variables and Java options whose names look like secrets, together with anything the admin's log masking patterns in `docker.sparkLogMaskingRegexes` match.
    - **Query Results Storage**: Query results are now read and deleted with the platform's own storage access rather than with keys carried in the result ticket, and a ticket may only name its own query's folder. Results of a query whose data plane was removed show as expired, and if domain or compute Spark settings moved where results are written, results saved before the upgrade show as expired until those computes are restarted.
    - **Storage Certificate Check**: The compute proxy can now check the TLS certificate of S3-compatible storage, with `services.sparkProxy.verifyStorageTls: true`, off by default. With it on, the CA bundle has to hold the storage's CA, an HTTPS storage address without a bundle is refused at install, and a `caCertificates` Secret has to exist in each connected Spark namespace.
    - **Azure Storage Account Key**: The storage account key can now be kept in a Kubernetes Secret and referenced with `storage.azureSettings.storageAccountKeySecret`, instead of being written into the installation settings.
    - **Docker Registries Across Namespaces**: One private Docker registry can now serve Spark jobs in several namespaces, with no copy per namespace, and admins can change the list later. Saving a registry when one namespace cannot be checked now saves the others and names the one that failed.
    - **Vault and OpenBao**: A data plane that uses Vault as its secret store can set `secretStore.vaultSettings.tokenSecret` instead of a plain text token, two domains can each have an integration of the same name, a new integration's connection can be tested before it is saved, and an unreadable token is now reported against the setting to fix.
    - **Spark Job Concurrency Without a Schedule**: Concurrency (**Allow**, **Replace** or **Forbid**) can now be set on a Spark job that has no schedule, and manual and API runs follow it on the Priority-Based flow. New jobs default to **Forbid**, and removing a schedule now keeps the job's concurrency instead of resetting it to **Allow**.
    - **Cron Schedules**: Saving a scheduled Spark job with a cron the scheduler would reject, including a field made only of commas, is now refused with the reason shown under the field, instead of saving a job that never runs. A cron that uses `7` for Sunday now runs on Sunday; a job saved with `7` before the upgrade stays unscheduled until its schedule is set to **None**, saved, then set to the cron again and saved.
    - **IOMETE SQL Additions on Spark Jobs**: Spark jobs now get the IOMETE SQL additions that compute clusters already had, so `SHOW VIEWS` works on JDBC catalogs in Spark jobs. It needs Spark image `3.5.9-v1`, `4.1.3-v2`, `4.2.1-v1` or later; an older image starts as before and logs one warning in the driver log.
    - **Job File Paths**: A Spark job can now name a file path inside its Docker image without typing `local://` in front of it, and the job form fills the prefix in and warns about paths Spark cannot find.
    - **Duplicate Names Across Domains**: A Spark job, and a Vault integration, can now have the same name as one in another domain. A duplicate name within one domain is still refused.
    - **Moving Jobs Back to the Legacy Flow**: Moving a domain's Spark jobs off the job orchestrator no longer moves other domains' jobs as well, and the V2 call now needs Spark job manage permission in that domain, as V1 already did. A job whose schedule only the Priority-Based flow can run is skipped and keeps running where it is.
    - **Admin User Management**: Admins can no longer change the email of a user who belongs to a private domain or who is synced from LDAP or an identity provider; an email change an admin does make is recorded in **Administration → Event Logs**, and the old address is notified. Changing a user between a personal account and a service account now asks for confirmation, expires that user's access tokens and removes its service account owners and run-as users. Where soft delete for users is on, a deleted user's username can no longer be reused for a new local account.
    - **First Sign-In**: On a new installation, the first sign-in with the temporary administrator password now asks for a new password before the console opens.
    - **Changes Take Effect at Once**: Domain, role and policy changes, domain membership changes, and changes to Docker registries, tag aliases and Vault configurations now reach every pod immediately. A newly created domain can be used and managed right away, without a short window of **no access** errors.
    - **Access Token Expiry Emails**: A token with several owners now gets one expiry warning addressed to all of them, without showing them each other's addresses. An address the mail server rejects still does not stop the rest.
    - **MCP Server**
      - New Spark job tools list a domain's Spark jobs and their runs, and read one job, one run, a run's Kubernetes events and its logs. They sit behind `services.mcpServer.sparkJobsTools.enabled`, off by default, and the platform masks secrets in what they return.
      - `get_query_result` now reads a SQL V2 result page by page to its last row, and `run_query`, `get_query_result`, `sample_table` and `execute_column_profile` return readable values: dates such as `2024-11-24`, timestamps in UTC, exact decimals and big integers, base64 for binary, and JSON for maps, structs and arrays.
      - `run_query` and `explain_query` now refuse a one-part `namespace` such as `default`. Pass `catalog.namespace`, for example `spark_catalog.default`.
      - `describe_table` now returns `metadata_notes`, which explains what its file and size fields measure.
    - **Model Gateway**: `services.aiServices.extraEnv` now refuses any name starting with `OTEL_`, and an install or upgrade that sets one stops with an error naming it. Set the trace export with `tracing.otlpEndpoint` instead.
    - **Table and Column Descriptions**: A table's description is now edited on its **Details** tab, in an editor with formatting buttons and a Write/Preview switch, rather than in a pop-up. Many column descriptions are saved in one call, so either all of them are stored or none is.
    - **Notebook Worksheets**: `.ipynb` worksheets in the SQL editor now follow the console's light and dark theme, colour Python and SQL as the rest of the console does, render markdown, add a copy button to code cells, and show parse errors in the standard error panel.
    - **Console**
      - Folder and worksheet names keep their spaces, so `my reports` is saved as `my reports`; spaces at the start and end are dropped.
      - Spark configuration keys on the compute and Spark job forms can be picked from a searchable list of known settings, and **Spark Settings** explains each setting when you hover its info icon.
      - The job template and streaming job forms are split into tabs, with a **Review** tab before you create or save, and tabs holding an error are marked.
      - Data Catalog and Data Explorer filter options are sorted by name, every filter shows an icon, the **Tags** filter is now **Classifications**, **Favorites** shows the same columns as **Search**, and a table's provider shows as a labelled badge.
      - **Administration → Event Logs** puts the time first with its time zone, no longer cuts off event names, and opens an event's details in a side panel.
      - The monitoring pages open faster and download much smaller preview images.
    - **Rate Limiter on Valkey**: The rate limiter now runs on Valkey instead of Redis. The image name, service, port and Helm values are unchanged, so upgrading needs no change.
    - **Signed Release Images**: Every image a release ships, Spark included, is now signed, so you can verify it before installing.
    - **Published Image List**: An offline install that mirrors the published image list no longer misses the Spark Connect REST client image or the images pinned by the charts.
    - **Cloud Provider Check**: An install on cloud storage that does not set `cloud.provider` now stops at install time with a clear error, and the chart documentation shows which value to set.
    - **Job Orchestrator API**: The job orchestrator's API now requires a password, and a job can no longer create or change job orchestrator deployments and flows. A separately installed data plane needs `services.jobOrchestrator.apiAuth.value` from the control plane before it is upgraded.
    - **Doris Compute CRD**: The `DorisCluster` custom resource definition now carries `volumes` and `volumeMounts` on every component, and Doris computes need Kubernetes 1.30 or later. Helm installs CRDs only on a release's first install, so an install managed with plain Helm picks the new fields up through the **Upgrade the CRDs** step in the chart README.
    - **Spark Version Details**: **Settings → General Info** now reports the Iceberg and Scala versions that each offered Spark version bundles, read from the images themselves rather than kept by hand, and hides a version it does not know.
    - **Platform Security Updates**: Resolved critical and high-severity CVEs in the metastore image, by dropping the jars the metastore never loads and patching the rest without changing the Hive version, and in the backend services and the Jupyter notebook image, which no longer carries the JAXB runtime or the GPL-licensed pylint plugin, so a notebook user who turned on pylint checks no longer gets them. The gateway image is now rebuilt weekly to pick up operating system fixes. No change in behavior and no migration required.
  </Improvements>

  <BugFixes>
    - **Security Fixes**: Fixed several security issues.
    - **Namespaces in the SQL API**: A query sent without a namespace now runs in the compute's default namespace, even after the same user ran a query in another namespace. Temporary views and session settings now apply only to queries in the same namespace.
    - **Queries Stuck as Running**: A query that fails over a long list of values, such as a large `IN (...)` list, now ends as failed with its error message instead of staying **Running** for good. On the V1 SQL API, a query that hits an internal error now ends **Failed** straight away with the error's name and message, where it used to sit at **Running** for up to nine hours.
    - **Removed Query Results**: Reading or exporting a V2 query's stored results after they have been removed from storage, for example by a bucket lifecycle rule, now answers `410` and asks you to re-run the query, instead of a `500` asking you to try again later.
    - **Spark Job Runs**
      - Starting a Spark job run or a streaming job through the API with no request body now works, instead of failing with an internal error.
      - Executors stopped at the end of a successful run now show as **Normal** Kubernetes events with a readable message, instead of `SparkExecutorFailed` warnings with garbled text. Executors that really failed are unchanged.
      - Runs cancelled or failed before they started now report when they ended, in the runs API, in SQL query schedules and in Spark job notifications, instead of leaving the field empty.
      - A run with no expected start time now shows its creation time, and a repeated Kubernetes event now reports a count of 1 with the time it was last seen.
    - **Audit**: The admin Audit page now shows the right database, table and columns for each data access, and reports an error instead of an empty page when the audit data cannot be loaded.
    - **Catalogs on S3-Compatible Storage**: In a private domain on S3-compatible storage, tables can now be created in an IOMETE-managed catalog right after the catalog is created; a catalog created before this fix needs to be saved once. An admin's **Test Connection** now fails for a catalog that has its own keys and no endpoint, because that catalog's tables go to AWS S3.
    - **Malformed Requests**: A Spark job, job run or task run looked up with a malformed id now answers **not found** instead of an internal server error, an API request with an empty `Authorization` or `X-API-Token` header answers `401` instead of `500`, and a failed CSV export, log download or deployment configuration request answers a readable JSON error instead of plain text.
    - **Worksheet Names Object Storage Refuses**: The SQL editor now explains why a worksheet or folder name was refused, for example that the object storage does not allow spaces in names, instead of reporting an internal system error.
    - **Resource Groups** `BETA`: With the `resourceGroupRoles` flag on, a resource group can no longer be saved with a namespace its domain does not have, a resource role can no longer be given to someone who is not a member of the domain, and the built-in **Owner** resource role is gone, so use **Contributor** for the same access or add the person to the group's owners to let them manage it. Existing resource groups have their namespaces filled in from where their resources run, by a background pass after the upgrade.
    - **Console**
      - The Spark Applications list no longer has an **Enqueued** tab; queued runs appear under **Starting**, and a queued run that is aborted or fails before it starts updates without a refresh.
      - Switching between the compute tabs no longer makes the page blink.
      - **Reset password**, which is disabled for a user synced from LDAP or an identity provider, now says why on hover.
      - Running a chart query on a stopped compute now offers to start it from the chart editor, and the SQL draft stays open.
      - Creating or editing an event stream no longer warns about a missing storage volume as soon as the form opens, and event stream pages show the size set for your install instead of a fixed 2 vCPU / 4 GiB.
      - Images from other websites in table descriptions and dashboard text now show as links instead of loading, and links to other websites open in a new tab.
      - Internal catalog addresses that could not be used are no longer shown.
      - Copying the address of a Data Catalog tab now gives a link that opens that tab, and older bookmarks still work.
  </BugFixes>

  <Deprecations>
    - **MCP Server CA Setting**: `services.mcpServer.iometeTls` is deprecated and will be removed in a future release. Add `caCertificates` now. Keep the old setting only while you may still install a version older than `v4.0.2`, which ignores `caCertificates`. An install that still sets it gets a warning in the upgrade output.
    - **Moving Spark Jobs Back to the Legacy Flow**: The API calls that move a domain's Spark jobs off the job orchestrator back to the Legacy flow are deprecated and will be removed in a later release, now that the job orchestrator is the default flow. They keep working until then.
  </Deprecations>

**Spark version:** [4.2.1-v2](./spark.md)
**Iceberg version:** 1.12.0-iomete-6

</Release>

<Release version="4.1.0" date="November 30, 2026">
  <ReleaseDescription>
    This is an STS (short-term support) release, supported until February 28, 2027. See [Supported Releases](./supported-releases.md).
  </ReleaseDescription>

  <BreakingChanges>
    - **Private Image and Chart Registry**: From this release, IOMETE images and Helm charts are published only to a private registry. Installing or upgrading needs the pull token that comes with your license or trial, and the new chart address. Earlier versions keep using the registry they already use.
    - **Domain Membership Is Required**: Access to a domain, including **Default**, now requires membership, directly or through a group, and domain roles apply to members only. Before upgrading, add the people and groups who need access as members. Existing role assignments are kept and apply once the person is a member.
    - **Deprecated Data Catalog Tag Endpoints**: The deprecated tag endpoints under `/api/v1/domains/{domain}/data-catalog` and `/api/v2/domains/{domain}/data-catalog` now file a classification change request for review and answer `202`, instead of applying the change and answering `204`. Adding a tag that does not exist answers `404` instead of creating it, adding one the asset already has answers `400`, and a caller who is not a member of the domain answers `403`. Use `POST /api/v1/domains/{domainId}/governance/classification-requests` instead.
    - **Domain Bundle Authorization**: Removed the `domainLevelBundleAuthorization` setting and the `bundle` property on the domain APIs. The setting has been off since 4.0 and the property was never filled in, so there is nothing to change. Domain access is managed with domain members and roles.
    - **Namespace Access on Resource Groups** `BETA`: With the `resourceGroupRoles` flag on, namespaces now belong to a resource group rather than to a domain role, and a role's namespace grants no longer give deploy access. Give those users the namespace's resource group permission instead. The flag is off by default, and installs that leave it off are unchanged.
    - **MCP Query Status No Longer Returns SQL Text**: `get_query_status` no longer returns the query's SQL statement, on both SQL API versions. An AI agent or integration that read the SQL from this call must get it from `get_query_result` or `cancel_query` instead, which are unchanged.
  </BreakingChanges>

  <NewFeatures>
    - **Private Domains**: A private domain is managed entirely by its own owners. Its members, groups, catalogs, data security rules and data stay inside the domain.
      - **Turning It On**: Off by default. Set `features.privateDomains.enabled: true` in the data plane Helm values. While it is on, every new domain an admin creates is private. Existing domains stay as they are.
      - **What Admins Do**: Admins create the domain, name its first owners, assign it namespaces and share global catalogs with it. They see its users read-only, and **Reset password** is disabled for those users.
      - **What Admins No Longer See**: Admins cannot see or change the domain's members, groups, catalogs, data security rules, table maintenance settings, access tokens or queries, and cannot browse its schemas or read its data.
      - **Owners Manage the Domain**: Owners add and remove members, create the domain's own groups and service accounts, and manage its catalogs and data security rules. Its data security rules accept only the domain's own users and groups.
      - **External Catalogs**: Owners can add external Iceberg REST and JDBC catalogs next to the IOMETE-managed one. A REST catalog signs in with an access token or OAuth2 client credentials (`credential`, `scope` and `oauth2-server-uri`), and the connection is tested on one of the domain's running computes. Setting **Access delegation** to remote signing or vended credentials lets a catalog whose storage sits elsewhere be read without storage keys of its own.
      - **Data Catalog**: Run the Catalog Sync marketplace job, `5.2.1` or later, inside the domain to index its own catalogs, as an owner or a domain service account that can read them.
      - **Upgrading From 4.0.3**: An install that turned private domains on in `v4.0.3` has to set `features.privateDomains.enabled: true` when upgrading, or new private domains can no longer be created. Existing private domains keep working either way.
    - **Restricted Kubernetes Identities for Spark Workloads**: Spark jobs and compute clusters now run under their own limited Kubernetes identity, separate from the one the platform's own services use. On by default where the Helm chart manages service accounts and no workload identity annotations are set. An admission policy enforces the limits and can be switched off. Scheduled jobs follow the change without being saved again.
    - **Domain Owners in Settings**: A domain's owners are now managed in the **Domain Owners** row on **Settings → General Info**, where they can be assigned and removed, and ownership can be transferred. A private domain's owners manage this themselves; in other domains it stays with domain managers. Everyone else sees the owners as before.
    - **Marketplace Job Image Aliases**: A Spark job can now follow the released version of a marketplace job by referencing it as `${marketplace-iom-catalog-sync}` rather than a fixed tag, so it picks up each new release of that job automatically.
  </NewFeatures>

  <Improvements>
    - **Spark 4.2.1 Is the Default**: New compute clusters and Spark jobs now default to the Spark image `4.2.1-v1`, up from `4.1.3-v3`, which stays selectable. Existing computes and jobs keep the image they already use. See the [Spark release notes](./spark.md).
    - **Marketplace Jobs**: Job templates now deploy Catalog Sync `5.2.1`. A run inside a private domain indexes only the catalogs that domain owns, and a catalog or schema the job cannot list or read is now skipped instead of being reported as empty, which used to delete its tables from the Data Catalog. The new version also runs on older platform versions. See the [Marketplace Jobs release notes](./marketplace-jobs.md).
    - **SQL Editor**
      - Running a statement again now refreshes that statement's own result tab instead of opening a new one, keeping its name, number, pin and position. A pinned tab is never overwritten, and **Run highlighted in new tab** is in the **Run** menu.
      - A statement with no result, such as `INSERT`, `UPDATE`, `DELETE`, `CREATE` or `DROP`, now confirms itself with `INSERT completed successfully` instead of an empty table, and its header no longer reports `0 rows`.
    - **SQL API V2 Errors**: A query with a mistake in it, such as a syntax error or a catalog, schema, table, column or function that does not exist, now answers `400` with the engine's own message instead of `500` and "please try again later". A write that data access rules deny answers `403` at submit. Scripts and agents that retry on server errors no longer retry these queries forever, and errors from the compute itself still answer `500`.
    - **Data Catalog**
      - **Search** results are now a table with Name, Catalog, Database, Provider, Columns, Rows, Classification tags, Owners and a favourite star, with the search box, filters and **Show deleted** in one toolbar and a choice of 25, 50 or 100 rows per page.
      - The page has its own **Data Catalog** title with a documentation link above the tabs, the indexing notice has moved up beside it, and the **Favorites** and **Classification Requests** tabs show how many favourites and open requests you have.
      - The indexing notice can now be dismissed, and stays dismissed for the person who closed it, without hiding it from anyone else using the same browser.
    - **Spark Catalog Credentials**: The `credential` property of a Spark catalog, which carries an Iceberg REST catalog's OAuth client secret or access token, is now masked in the console and the API. Sending the mask back keeps the stored secret, and creating a catalog with a masked value is refused.
    - **Vault Secrets on Spark Jobs**: Using Vault secrets on a Spark or streaming job now requires **Use** permission on each of those Vault configurations, for both the person saving or running the job and the user it runs as. A job saved through the API without a run-as user now runs as the person who created it. Existing jobs keep running until they are next saved.
    - **Least-Privilege Default Role**: A new domain's default role, which every member gets, no longer lets members manage members and roles, secrets, Spark settings, the data catalog or marketplace apps; reading those is unchanged. Existing domains keep their current default role, which an admin can trim by editing it.
    - **Access Token Expiry**: A token expired before its end date now shows the day it was expired instead of its original date, so it is cleaned up and its name can be reused on schedule. Regenerating such a token renews it for the time it was in use rather than its original length.
    - **Duplicate Names**: Saving something whose name is already taken, such as a data security policy, now answers `409` with a message naming the value, instead of a generic database error.
    - **Resource Group Create Permission** `BETA`: With the `resourceGroupRoles` flag on, a resource group's create permission now also lets its members create a compute, Spark job, Jupyter container or event stream in that group, alongside the domain role's existing create permission. Flag off: unchanged.
    - **Resource Group Namespaces** `BETA`: With the `resourceGroupRoles` flag on, any member of a domain can now see the namespaces assigned to its resource groups, not only domain owners and admins, who stay the only ones who can change them. Flag off: unchanged.
    - **User Pickers**: Owner, member, policy, resource group and service account pickers now show each person's full name next to their username, and open wide enough to keep long usernames whole.
    - **Monitoring Stack Logs**: Pod logs collected by the monitoring stack now all reach the log store and can be queried in Grafana, where over half were silently dropped and Grafana could not read them at all, and the log collector uses far less CPU on each node. Upgrading the monitoring stack with no log storage configured now stops with a message listing the settings to add, instead of installing and storing nothing.
    - **Browser Error Reporting**: The gateway's content security policy no longer lets a browser on a customer install send console errors to IOMETE's error tracker.
    - **MCP Server**
      - A missing permission now comes back as a permission error naming the permission or role, instead of reading as a sign-in problem.
      - Where SQL Editor V2 is off, responses now say that the query ID cannot be searched for in Query Monitoring and that a restart of the SQL service can lose a running query.
      - Sign-in and console links can now use your public address while the server calls the platform inside the cluster, with `services.mcpServer.urls.backendSplit: true`, which is off by default. A base URL that carries a user name, a query or a fragment is now refused at startup instead of quietly sending every call to `/`.
      - Errors from `get_query_result` and `cancel_query` now name which SQL API version answered them, as the other tools' errors already did.
    - **Spark UI for Finished Runs**: Opening the **Spark UI** of a finished Spark run now shows a loading page while Spark History prepares the application, then opens it, instead of failing with a gateway timeout on a large application. A running application opens its live Spark UI as before. While Spark History is busy, the loading page now keeps waiting and opens the Spark UI when it is ready, instead of giving up after about two minutes and asking you to refresh.
    - **Spark Run Metrics**: A finished run whose metrics Spark History has not prepared yet now reports **Not available yet** instead of showing zero tasks, zero duration and zero bytes. A busy period on Spark History no longer leaves the runs that follow it archived without their metrics.
    - **Workload Isolation**: Spark workloads are now more strictly isolated from the rest of the data plane.
      - The install's `internalAuth.mode` setting now covers the lakehouse agent as well, on both built-in and separately installed data planes.
      - Spark executors receive only the Hadoop configuration, the Java truststore and the secrets listed in `serviceAccount.sparkExecutorSecrets`.
      - The job orchestrator worker no longer has access to the Kubernetes API. Where job logging to S3 is on, the worker restarts once during the upgrade.
      - Spark settings that change how a workload's pods are built are now ignored, so pass credentials to jobs with IOMETE secrets. Scheduled jobs are redeployed once during the upgrade.
    - **Group Grants Across Domains**: Granting access to a group owned by another domain, in a role assignment, a resource group role or a service account's owner or run-as groups, is now refused with `400` naming the groups to remove.
    - **Gateway Pod Placement**: Gateway pods can now be spread across nodes with `services.gateway.podAntiAffinity.enabled: true`, off by default. It is a preference, so the gateway still starts when only one node has room for its pods.
    - **Model Gateway Tracing**: The Model Gateway can now export a trace for each request, the call to the model provider included, to your own OpenTelemetry collector. Off by default, turn it on by setting `tracing.otlpEndpoint` to the collector's address.
    - **Platform Security Updates**: Resolved a critical Java runtime vulnerability in all backend services, high-severity CVEs in the core, identity and data plane init services, and the Python and UI dependency CVEs in the job orchestrator. No change in behavior and no migration required.
  </Improvements>

  <BugFixes>
    - **Spark Connect REST Service**: Fixed the service being killed as it started on nodes running the newest Linux kernels, which could block an upgrade. It sized its heap against the whole machine instead of its own memory limit. Only installs on `v3.19.2`, `v4.0.2` and later were affected.
    - **Cancelling a Query**
      - A query is no longer recorded as cancelled when the compute did not actually stop it, for example because it had not started yet or the cancel timed out. Such a query keeps its real status and ends **Completed**, **Failed** or **Cancelled** according to what happened, instead of hiding its result behind a permanent **Cancelled**. The console now reports that the cancel did not take and lets you try again, and cancelling someone else's query says that only its owner can.
      - A cancel through the V1 SQL API now returns the query's real end time, which used to equal its start time.
    - **Automatic PII Tagging**: Catalog Sync's PII detection works again on installs with the Spark workload network policy enabled, where the policy blocked the job from reaching the PII analyzer, so no PII tags were ever detected.
    - **Schema and Table Listings**: Fixed `_` and `%` in a schema or table name being read as wildcards, so describing `sales_eu` could return `salesXeu`, listing its tables could return another schema's, and a broken schema listed as empty instead of reporting its error.
    - **New Catalogs in the Data Catalog**: A catalog can be tagged and browsed in the Data Catalog as soon as it is created or shared with a domain, instead of answering not found or access denied for up to five minutes.
    - **Dashboards**: Fixed dashboard widgets showing **Failed to load data** after a page reload on domains running SQL Editor V2, which ran their queries on the V1 query API and then read the saved results from V2. A widget that never receives its completion event now finishes anyway, instead of spinning for good, and gives up after ten minutes. A dashboard saved before this upgrade shows its empty state until it is refreshed once.
    - **Resource Groups**: Resources added to a resource group before 4.0 now show their names instead of an identifier, and name search finds them. The names are filled in by a background job after the upgrade, and the resources page looks up anything still missing as it loads.
    - **LDAP Sync**: Fixed LDAP sync stopping for the whole install when a private domain owned a group with the same name as an LDAP group. That LDAP group is now skipped and everything else syncs.
    - **Domain Settings**: Users who are not admins can now open a domain's **Settings → General Info** and see its id, owners, description and platform settings, instead of an access denied message. If one part fails to load, the rest of the page still shows, with a retry for the part that failed.
    - **Security Fixes**: Fixed several access check and input handling issues in the platform API. Nothing changes for normal use, and we recommend upgrading.
    - **Jupyter Containers Turned Off**: Where Jupyter containers are turned off, the Jupyter container API now answers `409`.
    - **Catalog Access While the Identity Service Is Down**: Fixed Spark catalog access stalling, admin catalog lists hiding catalogs and admins being refused on domain pages while the identity service was unreachable or still mid-upgrade, on installs that have never had a private domain. Introduced in `v4.0.3`.
    - **Console**
      - The group filter on the **Data Security** policy lists now matches mask, row filter and tag policies, where it only ever matched access policies and returned nothing on the other lists.
      - A compute's custom Docker image can be cleared again, so the compute returns to the platform's default image on save. The stored image used to reappear as soon as it was cleared. This is a regression from the 3.x line.
      - The health check pages show **No uptime data** for a service with no data in the last 48 hours, instead of `NaN% uptime`.
      - User menu items show their hover state in dark mode again.
    - **Access Token Expiry Emails**: Fixed expiry warnings never reaching some token owners. Each owner is now emailed separately, so one address the mail server rejects no longer stops the rest, and the notice goes to the owner's current email address instead of the one stored when the token was created.
    - **Enterprise Catalog Table Rename**: Renaming an Enterprise Catalog table into a database that does not exist is now refused with a clear error and leaves the table where it was, where such a rename could lose the table. A rename that another operation beats to the destination name now answers `409`.
    - **Data Catalog**: The **Learn more** link on the Data Catalog's empty state now opens the Catalog Sync guide, instead of a page that no longer exists.
    - **Spark Job Concurrency**: A Spark job set to `Forbid` no longer starts a second run while the first one is still starting, which could leave two runs of the same job working at once. Runs that have been triggered but have not started yet now count as active.
  </BugFixes>

**Spark version:** [4.2.1-v1](./spark.md)
**Iceberg version:** 1.12.0-iomete-2

</Release>

<Release version="4.0.3" date="November 18, 2026">
  <BreakingChanges>
    - **Domain Secrets API**: Removed the deprecated V1 endpoint `GET /api/v1/domains/{domain}/secrets/{key}`, which the V2 secrets API replaced in an earlier release.
    - **LDAP Usernames That Differ Only by Case**: LDAP sync now stops when an LDAP username matches a local user's except for upper or lower case, such as `JohnDoe` and `johndoe`, and names the local users in the way. Before, the sync either failed with a database error or created a second account for the same person. Before upgrading, look for local users whose names match LDAP users apart from case. Delete each one and sync again to let LDAP manage it, then grant its roles and group memberships again, or leave it out of the LDAP user filter to keep it local.
  </BreakingChanges>

  <NewFeatures>
    - **Driver Volume**: Compute clusters and Spark jobs now have a **Driver volume** picker next to the executors' one, so the Spark driver writes its scratch files to an on-demand PVC instead of the node's local disk. Node disk stays the default and existing computes and jobs are unchanged. Single-node computes and jobs gain the most, since they have no executor pods and the executors' volume never applied to them.
    - **Member Permissions**: User and service account pages under domain **Settings → Members** have a read-only **Permissions** `BETA` tab, listing what the member can do, which resource group or namespace it applies to, and whether it was assigned directly or inherited from a group. Filter by Domain, Resource groups or Namespaces, and search. The tab appears only when the `resourceGroupRoles` rollout flag is on, which is off by default.

      <Img src="/img/getting-started/release-notes/4.0.3/member-permissions.png" alt="Permissions tab on a user's page under Settings, Members, listing each domain resource type with its View, Edit, Manage and Use permissions and the role it comes from" maxWidth="900px" />

    - **OpenShift Support**: The data plane now installs on OpenShift under its default security settings, with no extra permissions needed. Installs on other platforms are unchanged.
    - **Argo CD Installs**: IOMETE can now be installed and managed with Argo CD. See [Argo CD](../../argocd.md).
    - **Dynatrace Logs**: The console can now show and download Spark, compute, Event Stream and Jupyter logs stored in Dynatrace. Set `logging.source: dynatrace` with your environment URL and a platform token that has the `storage:logs:read` and `storage:buckets:read` scopes. IOMETE reads logs from Dynatrace but does not send them there, so install the Dynatrace Log module on the data plane cluster to collect them. See [Logging](../../architecture-deployment.md#logging).
  </NewFeatures>

  <Improvements>
    - **Data Plane Workloads Network Policy**: An optional network policy keeps compute clusters, Spark jobs and Event Streams away from the platform's internal services, leaving them the data plane gateway, the metastore, the lakehouse agent, DNS, the Kubernetes API and public addresses. Off by default, turn it on with `networkPolicies.dataPlaneWorkloads.enabled: true`, and first list any private address your workloads need, such as object storage, under `extraEgress`. A separate `networkPolicies.controlPlane.enabled`, also off by default, restricts who can reach the platform's own pods. See [Network Policies](../../network-policies.md).
    - **Search Service Key**: Each install now generates its own key for the Data Catalog search service, instead of sharing one built into the chart. The key is created during the upgrade with nothing for you to change; to supply your own, set `typesenseApiKey.existingSecret`.
    - **Data Access Policy Downloads**: Compute clusters now rebuild their data access policies only when something changed, instead of every ten seconds. Policy changes still reach running computes within seconds, with much less background load on both the computes and the platform.
    - **Check Access**: The times on **Administration → Data Security → Check access** now report when the catalog service loaded the policies and classification tags it answered with, and the policy time is labelled **Policies loaded**. A change that has not reached the catalog service yet is now visible, instead of looking as though it failed.
    - **Rolling Spark Event Logs**: Spark can now write its event log in parts as a run proceeds, so a long run keeps its history even when the driver is killed before it closes the log. Off by default, turn it on with the `sparkEventLogRolling` rollout flag.
    - **System Table Storage**: The Iceberg tables IOMETE keeps for query history, activity and maintenance runs now delete superseded metadata files as they commit, instead of leaving them behind to grow without limit. Existing tables pick this up the first time the archival job runs after the upgrade.
    - **OIDC Endpoint Discovery**: The OIDC provider form now takes one **Issuer URL** and reads the provider's discovery document through the platform, so deployed consoles show the endpoints it found instead of always reporting that the document could not be read. Override any endpoint, or enter them all by hand when the provider publishes none.
    - **Catalog Scope**: Users no longer see table metadata or snapshots from catalogs their domain is not granted, in the Data Catalog metadata export and in the database browser. The deprecated `/api/v1/schema` API now answers `403` for users who are not members of the default domain. Users who already had access see no change.
    - **Image Pull Policy**: `docker.pullPolicy` now defaults to `IfNotPresent` instead of `Always`, so an image is pulled only when the node does not already have it and a registry outage no longer blocks pod restarts. Jupyter, Event Stream and Spark pods now follow this setting as well, and the ones you already have keep `Always` until they are next redeployed. If you reuse a tag such as `latest` for a custom Spark image, set `docker.pullPolicy: Always` to keep picking up updates.
    - **SQL Editor Full Screen**: Full screen for query results is now part of the page address, so a copied link opens in full screen, and the sidebar folds to its icon rail instead of disappearing. Opening another worksheet or editor tab now leaves full screen, where it used to be remembered.
    - **Feature Flags**: **Administration → Feature Flags** now shows a `BETA` tag on flags for features that are in beta, starting with Resource group roles.
    - **Marketplace Jobs**: Job templates now deploy Data Compaction `1.2.16` and Kafka Iceberg Stream `1.3.0`. Both move to the Spark 3.5.7 base image, which clears a large number of critical and high-severity CVEs, and both now run as user `1001` instead of `185`, so update any pod spec of your own that pins the old user. Cleanup Untracked Table Folders moves to `0.1.6`, which now also cleans a database's `<warehouse>/<database>` folder when its tables use that as well as `<warehouse>/<database>.db`, and leaves alone folders still used by tables in other databases or catalogs. Run it in dry run mode first, since it can now propose folders it did not before. See the [Marketplace Jobs release notes](./marketplace-jobs.md).
    - **Platform Security Updates**: Resolved critical and high-severity CVEs in the backend services and in the Jupyter notebook and gateway images. No change in behavior and no migration required.
  </Improvements>

  <BugFixes>
    - **Spark History Server**: Fixed the Spark History Server running out of heap and then serving nothing while its pod still reported **Running**. Its heap now scales with the pod's memory limit, an out-of-memory error restarts the pod, and health checks mark it unready. Set `services.sparkHistory.heapSize` to choose the heap yourself, or `services.sparkHistory.probesEnabled: false` to turn the checks off.
    - **Spark Connect and Spark Job Restarts**: Fixed Spark Connect and Spark jobs getting stuck in **Submitted**, or restarting repeatedly for several minutes, when a failed start was retried, such as right after installing IOMETE or restarting the cluster. A job whose driver disappears, for example with its node, now follows its restart policy within about ten seconds instead of sometimes staying in **Submitted** or **Running**, and jobs already stuck that way are picked up shortly after the upgrade.
    - **Database Explorer**
      - Fixed a `spark_catalog` database that holds no Iceberg table failing to open. An empty `default`, or one holding only Hive or parquet tables, returned `Namespace does not exist` or listed as empty. Only installs whose shared schema server runs a Spark 3.5 image were affected.
      - Fixed the Spark service behind the Database Explorer being evicted when its node was consolidated, which broke schema calls until it next restarted. It now carries the install's Spark pod annotations, so node eviction protection applies to it too.
      - The Explorer no longer lists tables, opens table details or returns snapshots that data security policies hide from the user, on installs running with `arrowFlightForDbExplorer` on. A hidden table now answers as a missing one, and opening a database that holds only Hive tables can take a little longer.
    - **Data Explorer**: Sorting the table list by **Size** or **Total Storage** now treats `0 B` tables as the smallest, instead of placing them after the largest.
    - **S3 Browser**
      - Browsing a bucket in a different region from the catalog's storage configuration now reports an error naming both regions, instead of a generic `500`. A wrong endpoint gets its own message, and the storage connection test's **List** check shows the same text.
      - The bucket list now offers only the buckets in the catalog's region, so every bucket it lists opens.
    - **Long Queries on Remote Data Planes**: Fixed a healthy long-running query on SQL Editor V2 being marked as failed while its compute was still running it, so its result was never returned. Only remote data planes (those running in a different Kubernetes cluster from the control plane) were affected.
    - **Catalog Connection Test**: Testing an external catalog with a wrong password now uses one login attempt instead of three, so it no longer locks a database account whose policy allows three failed logins. This applies to JDBC, external Iceberg and Enterprise catalog tests.
    - **LDAP Sync**
      - Fixed sync failing for good once a deleted local user or group shared a name with one in LDAP. LDAP now takes the deleted record over, without restoring its old roles or group memberships.
      - A blocked sync now names up to three of the local users or groups in the way and says how to clear them, instead of giving only a count.
    - **Admin Webhooks**: Fixed **Administration → Webhooks** showing no results for a domain whose display name differs from its id, such as **Default Domain**.
    - **Splunk Logs**: The **Logs** tab now reports that logs could not be read from Splunk, instead of a generic internal system error.
    - **SSO Sign-In**: Fixed OIDC sign-in failing when the identity provider's issuer URL ends with a `/`, as Auth0's does.
    - **Credentials in Debug Logs**: Fixed compute and SQL endpoint logs holding access tokens, storage access keys and database passwords in plain text when `spark.log.level` was set to `debug`. The Spark UI's **Environment** tab now also hides storage access key ids and database user names.
    - **Resource Groups**: Namespaces added to a resource group on an older version now show their names in the group's resources list and on a member's **Permissions** tab, instead of an identifier. Searching and sorting by name still miss those namespaces.
    - **Spark Connect REST Client**: Its cached Spark sessions now expire after 15 minutes instead of 3, so fewer V1 admin API requests fail because the session behind them had gone. Set `services.sparkConnect.restClient.env.sparkSessionCacheTimeoutMinutes` to choose your own timeout; a value you already set is kept.
    - **SQL Editor**
      - Unsaved worksheet text is no longer discarded when a save fails. The toolbar shows **Saving…**, **Saved** or **Not saved, retrying**, a failed save is retried every ten seconds, and closing the tab asks first while text is still unsaved.
      - `SELECT`, `WHERE`, `GROUP BY`, `ORDER BY`, `HAVING`, `DISTINCT` and `LIMIT` are coloured as keywords again, instead of taking the colour of column names.
      - Result columns have their right borders back, and the **Run** button no longer shifts while a query runs.
      - A worksheet shows the same icon in the Worksheets tree and on its editor tab.
      - Changing a worksheet's compute several times quickly no longer snaps the picker back to an earlier choice.
      - A failed query's result header now shows how long the query ran and `0 rows`, with **Failed** and **Logs** at its right end as for every other status, instead of leaving the gap where the duration and row count would be. The chart view is turned off for a failed query, and its result opens on the error message.
      - A worksheet's result header now reads `269 rows` rather than `269rows`.
    - **Console**
      - Relative times round down, so a run started an hour and forty minutes ago reads **an hour ago** rather than **2 hours ago**.
      - Starting a Jupyter container from the list moves its row to **Starting** at once, instead of leaving it **Stopped** until the page is refreshed.
      - A failed activity chart refresh on the Spark Applications page no longer freezes live updates, which left the **new applications** count growing and **Resume live updates** doing nothing.
      - Copying on an install served over plain HTTP now copies plain text only, so a token pasted into a document no longer arrives in the console's own colours and font, and copying an empty cell clears the clipboard and reports success.
      - Clicking inside the error dialog of a Worksheets or Database tree row no longer retries that row or moves the tree's focus.
      - User and group tags no longer appear as blue underlined links, and still open the person's page when clicked.
      - Vertical dividers sit centred in their row on the OIDC issuer field, audit event details, full-screen run logs and the SQL editor dialog.
      - Values cut off in the Compute list's **Image**, **Driver**, **Executor** and **Namespace** columns, and in the Job Templates list's **Driver**, **Executor** and **Schedule** columns, now show in full on hover.
  </BugFixes>

**Spark version:** [4.1.3-v3](./spark.md)
**Iceberg version:** 1.11.0-iomete-7

</Release>

<Release version="4.0.2" date="November 10, 2026">
  <BreakingChanges>
    - **V1 Schema API Routing**: Removed automatic V1 forwarding when `arrowFlightForDbExplorer` is enabled. Enable `schemaV1ForwardToV2` to retain forwarding after upgrading. Without forwarding, V1 requires the `iom-spark-connect-rest-client` service. See [Forwarding V1 Routes to V2](/resources/user-guide/sql-editor/database-explorer-api-migration#forwarding-v1-to-v2).
    - **V2 Schema API Responses**: Changed status codes, type names, the table comment field location, and secret redaction. Review the [Behavior Differences](/resources/user-guide/sql-editor/database-explorer-api-migration#behavior-differences) before upgrading clients that call V2 or forward V1 requests to V2.
    - **V1 Schema API on Spark 4.1**: With the new Spark 4.1 default, V1 encloses namespace names that begin with a digit in backticks, such as `` `1db` ``, and adds a `Statistics` row to table details. See [Schema Server Image](/resources/user-guide/sql-editor/database-explorer-api-migration#schema-server-image).
  </BreakingChanges>

  <NewFeatures>
    - **Webhook Notifications**: Job and compute alerts can now go to Slack, Microsoft Teams, PagerDuty or your own HTTPS endpoint, as well as by email. Domain admins manage webhooks under the domain's **Settings → Webhooks**, jobs and computes subscribe from their **Notifications** tab, and admins see every domain's webhooks under **Administration → Webhooks**. Generic webhooks send signed JSON and can't reach private or internal addresses unless an admin allows them. Failed deliveries are retried, and a webhook that keeps failing is switched off and its domain owners are emailed. On by default.
    - **Check Access**: **Administration → Data Security → Check access** shows what a user may do on a database or table, which policy decided each answer, and which columns are masked or row-filtered. Data Security admins and read-only admins can use it, and `GET /api/v1/admin/data-security/users/{user}/access` returns the same answer.
    - **Service Account Owners and Run-As Users**: A service account now has an **Access** tab where you assign users and groups as **Owner** or **Run-as**. Owners manage the account's tokens and access, Run-as members can only run as it. Existing accounts are unchanged: their current groups are recorded as owners on upgrade.
    - **GitHub Repositories in the SQL Editor**: Git repositories can now be on GitHub, both github.com and GitHub Enterprise Server, next to GitLab.
      - **Shared Read Token**: An admin saves one read-only token on a repository, and everyone in the domain can then browse it, open its worksheets and switch branches without adding a token of their own. A user's own linked token is always used first. The token is verified when saved, stored encrypted and never shown again.
      - Repositories added before this release keep working as they are, with each user linking their own token, until an admin saves a read-only token on them.
    - **SQL Syntax Checking**: The SQL Editor underlines syntax errors as you type and lists them in a new **Problems** panel, where clicking one jumps to it. It is advisory, works without a running compute, and never blocks **Run**.
    - **Resource Group Roles**: A role can now grant access to resource groups and to namespaces, rather than only per-resource permissions. Assign roles on a resource group's **Members** tab, and manage built-in and custom resource roles under **Settings → Roles → Resource roles**. Turn it on with the `resourceGroupRoles` rollout flag, which is off by default. While it is off, only per-resource permissions apply, and role assignments are kept but have no effect.
      - **Resource Role Details**: Opening a resource role under **Settings → Roles → Resource roles** shows the actions it grants and everyone it is assigned to, with the resource group each assignment covers.
      - **Namespace Role Access**: Domain **Settings → Namespaces** has a **Role access** column listing the domain roles whose members can deploy to each namespace, and **Resource group** is renamed **Resource group access**.
    - **OIDC Single Logout**: A **Sign out of identity provider** switch on the OIDC provider page ends the user's session with the identity provider when they sign out of IOMETE. Off by default. Register the redirect URL shown on the page with your provider first.
    - **OIDC Providers Without Discovery**: SSO can now use an OIDC identity provider that publishes no discovery document, such as MyGovId, by entering the authorization, token, JWKS and user info URLs, the issuer, and the claim that identifies the user. An issuer is required when the provider has no user info endpoint.
    - **V1 Schema API Forwarding**: Added the [`schemaV1ForwardToV2`](/resources/user-guide/feature-flags/schema-v1-forward-to-v2) feature flag to forward V1 schema requests to V2 without changing client URLs. The flag is disabled by default and requires `arrowFlightForDbExplorer`. Forwarded requests always retrieve live metadata; **List Catalogs** remains on V1.
  </NewFeatures>

  <Improvements>
    - **Spark 4 Is the Default**: New compute clusters and Spark jobs now default to the Spark image `4.1.3-v3`, moving the platform default from the Spark 3.5 line to Spark 4.1. `3.5.7-v7` stays selectable, and existing computes and jobs keep the image they already use. See the [Spark release notes](./spark.md).
    - **Marketplace Jobs**: Job templates now deploy the marketplace job versions this release ships: Data Compaction `1.2.14`, File Streaming `1.0.1`, Catalog Sync `5.1.1`, MySQL Sync `3.0.0`, Kafka Iceberg Stream `1.2.0` and Cleanup Untracked Table Folders `0.1.5`. See the [Marketplace Jobs release notes](./marketplace-jobs.md) for what changed in each.
    - **Access Tokens**
      - **Rename and Regenerate**: A token can be renamed, and its secret can be replaced in place while keeping its name and settings. Regenerating an expired token's secret also makes it active again, with a fresh expiry.
      - **Read-Only Admins**: A user with only the `READ_ONLY_ADMIN` role can create, rename, regenerate and delete their own tokens under **Administration → Access Tokens**. `POST /api/v1/auth/tokens` now rejects a `serviceAccountId` in the body with a `400`. Use `POST /api/v1/auth/service-accounts/{id}/tokens` for service account tokens.
      - **Audit**: The `platform_event_logs` system table now records which access token made each API request, in `token_id` and `token_masked`. If you already have this table, add the two columns with the `ALTER TABLE` statement in [System Tables](/user-guide/system-tables#platform_event_logs). Until you do, events are recorded without the token.
    - **Spark Applications**
      - **Why a Run Is Queued**: A run with status **Enqueued** now explains itself on its detail page: that the namespace's job scheduler is missing, paused or down, how many runs are ahead of it, or which run at the front of the queue is waiting for namespace quota and the CPU and memory it needs. High-priority runs that have not started yet now show `HIGH` instead of `NORMAL`.
      - **Paged List API**: `GET /api/v3/domains/{domain}/spark/applications` returns the list with `page` and `size` paging, an exact total, an optional time range, and server-side status and search filters, along with a matching `/timeline`. The v2 endpoint is unchanged.
      - **Kubernetes Resource Names**: Spark job resources are now named `job-<id>`, and executor pods are named after their driver even when the job sets its own application name. Existing jobs keep their current names.
      - **Scheduled Runs**: A scheduled run now shows `Scheduler` as its trigger.
    - **Compute Clusters**
      - **Restart Alerts**: A compute's **Notifications** tab has an **On Restart** event, so subscribers hear when it restarts automatically. A crash-looping compute sends at most one alert every 30 minutes.
      - **Restart Count**: Compute details and the Compute API report how many times the current Spark application has restarted automatically.
    - **Deleting Unused Resources**
      - **Domains**: A domain can be deleted once nothing in it is running. The refusal names each compute, notebook, event stream, Spark job and queued run that still needs removing.
      - **Data Planes**: A disconnected data plane can be deleted once no namespaces are assigned to it, and the refusal names the domains whose namespaces still hold it.
    - **Resource Groups**
      - **Resource Bundles** are now called **Resource groups** throughout the console, and a group can carry key/value tags, shown on its list, form and details.
      - With the `resourceGroupRoles` flag on, a resource group's **Members & Permissions** and **Roles** tabs become one **Members** tab, with a row per member showing either a role or their per-resource permissions, marked **Legacy**. Opening a legacy row offers to replace it with a matching role, or to create one. Namespace access stays a per-resource permission either way, since resource roles can't grant it.
    - **Data Explorer**: Database and table lists have a **Total Storage** column next to **Size**, covering history and metadata as well as the current snapshot.
    - **Power BI and Tableau**: On a compute's **Connections** tab, the Power BI and Tableau tabs show the Arrow Flight connector settings when Arrow Flight is enabled, instead of the Thrift server URL, which those connectors don't accept.
    - **Console**
      - **Faster First Load**: First-load JavaScript is about 30% smaller, and CSS is compressed with fonts and hashed assets cached, so the console opens faster.
      - **Refreshing Lists and Pickers**: List filters, form pickers and assign pickers have a **Refresh** action, and a refresh that fails is reported above the list you already have instead of replacing it.
      - **Links to People**: User and group names in lists, detail pages and Data Security policy conditions link to their pages.
      - **Namespaces**: Domain **Settings → Namespaces** shows each namespace's data plane.
      - **Settings on Phones and Tablets**: Below 1024 pixels wide, domain and admin **Settings** show either the menu or the selected page, with a link back to the menu. Wider screens are unchanged.
      - **Copying API Commands**: The **API operations** and **View code** dialogs have a **Bash / PowerShell** toggle, starting on PowerShell on Windows. The command shown before did not run in Windows PowerShell.
      - **Error Messages**: Errors in the SQL Editor's Database explorer and Worksheets, in Spark job run details and on dashboards now show a short summary with a **See more** link to the full text, which keeps its line breaks. These views no longer have a copy button.
      - **Service Account Help**: The **Service account** switch in the Create user drawer has an info tooltip explaining what a service account is.
    - **Query Result Paging**: `GET /api/v1/domains/{domain}/sql/queries/{query_id}/result` accepts `offset` and `limit`, so a large result can be read a page at a time instead of loading all of it at once. Calls without the parameters are unchanged.
    - **MCP Server**
      - A result too large for one response now says how to recover, such as how many columns to ask for per call, or how to page through the rest.
      - `run_query` reports that a query needs confirmation only when the statement policy will actually refuse to run it without one.
      - Audit records are written out on a timer instead of only at shutdown.
      - Large query results use less memory, since tools read only the data they need.
      - The `run_query` description tells agents that struct, array and map values can come back as text rather than JSON, and points them to `explain_query` for query plans.
    - **Gateway Rate Limiting**: Requests with no credential now have their own rate-limit pool, so anonymous traffic can no longer use up signed-in users' allowance. The defaults under `services.gateway.rateLimit.unauthenticated` match the previous shared limit, so upgrades change nothing.
    - **Login Lockout**: Ten failed sign-ins for an account within 15 minutes now block password sign-in for the rest of that window, and each lockout is recorded in the audit log. On by default, with a feature flag to turn it off.
    - **Sign-In Rate Limiting**: Browser sign-in, admin sign-in and the token endpoint can now answer `429 Too Many Requests`, with a `Retry-After` header, after repeated attempts from one client address. Off by default, because it needs your ingress to pass the real client address through to the gateway. Turn it on with `services.gateway.signinRateLimit.enabled: true`, and tune `rate` (default `10r/m`) and `burst` (default `10`) under the same key.
    - **Global Spark Settings**: A new setting whose key looks sensitive, such as one holding a password, token, secret or access key, is now locked automatically so its value stays hidden. Settings saved earlier are unchanged, and a row can still be locked or unlocked by hand.
    - **Database Explorer API**: Aligned V2 response fields, types, and status codes more closely with V1. All table details fixes require the shared schema server on `spark-py:4.1.3-v3` or later (Spark 4.1), the default in this release; if you pin an older Spark version in your Helm values, update it. See [Database Explorer API Migration](/resources/user-guide/sql-editor/database-explorer-api-migration).
    - **Private Certificate Authorities**: A new `caCertificates` setting points the platform at one Secret holding your CA bundle. The MCP server reads it first, and `services.mcpServer.iometeTls` is deprecated in its favour but keeps working. Nothing to change on upgrade.
    - **Jupyter Network Policy**: An optional network policy stops Jupyter containers reaching internal services and cloud metadata, leaving only the IOMETE gateway and the internet. Off by default, turn it on with `networkPolicies.jupyterContainers.enabled: true`. Notebooks reach cluster DNS through the `k8s-app: kube-dns` pods in `kube-system`; if your DNS runs elsewhere, list it in `networkPolicies.jupyterContainers.dnsServers`.
    - **SQL Service Memory**: `iom-sql` now defaults its Java heap to 78% of its memory limit, down from 85%, so an overloaded pod logs an `OutOfMemoryError` instead of being killed without a trace. Set `services.sql.maxRAMPercentage` to change it for this service alone. A lower global `javaOpts.maxRAMPercentage` still wins.
    - **Event Stream**
      - ⚠️ **Parallel Pod Start**: Event Stream pods now start in parallel, so one pod under backpressure no longer stops the others from being created. The upgrade recreates the StatefulSet and keeps the running pods. If you supply your own service account (`serviceAccount.create: false`), give it permission to get and delete StatefulSets in the IOMETE namespace before upgrading.
      - **Loader Memory**: The loader now gets the same Java heap share as the other services, fixing out-of-memory failures during compaction.
    - **Hive Metastore**: The metastore's logs now reach the pod output, and its deployment has readiness and liveness checks, so a metastore that has lost its database is reported instead of staying `Running`.
    - **Lakehouse Agent**: The data plane agent runs two pods by default, so Spark sign-ins survive one pod restarting.
    - **JVM Diagnostics**: Platform services expose thread dumps, thread state summaries and deadlock detection under `/api/v1/admin/diagnostics/threads`, for Domain Managers.
    - **Platform Security Updates**: Resolved critical and high-severity CVEs in the backend services and in the Jupyter notebook, gateway, rate limiter, Hive Metastore, Typesense and job orchestrator images. No change in behavior and no migration required.
    - **Security Hardening**: Fixes from a security review of sign-in, the API and the gateway. API documentation now requires signing in, sign-in pages can't be embedded in other sites, error responses and logs no longer expose internal details or secrets, and more routes check that you have access to the domain. Jupyter containers no longer receive a Kubernetes API token or internal control plane addresses; containers created before the upgrade pick this up the next time they are stopped and started.
  </Improvements>

  <BugFixes>
    - **Spark Job Scheduling**: Fixed the job scheduler's workers growing in memory on busy namespaces until they were killed, which briefly stopped job scheduling for that namespace. Events were failing to reach the scheduler through the gateway, and a failed worker's memory was never freed when it was replaced.
    - **Spark Connect REST Client**: Fixed API requests failing on larger workloads because the service ran out of memory while creating catalog sessions. Its heap now uses the same share of its memory limit as the other services.
    - **Spark Applications**: Fixed a run staying in `PendingRerun` forever when the previous attempt's Spark UI service or ingress had not finished being removed.
    - **Logs**: Viewing and downloading logs is more reliable on Splunk, Elasticsearch and Loki. Large downloads no longer fail or slow down the console, long logs no longer skip lines, slow Splunk reads end with a clear timeout message, Jupyter container logs open on Elasticsearch and Splunk, Loki compute driver logs work again, and Loki lines that aren't JSON are masked. For very large Splunk downloads, tune `splunk.log-download.read-timeout-seconds` and `splunk.log-download.window-hours` in system settings.
    - **Event Stream**: Fixed ingestion failing with `Invalid or expired token` on data planes that reach the control plane through the gateway.
    - **Data Plane Health and Links**: Data plane services report their real status on installs upgraded from 3.x, instead of always showing **No data**, and existing computes, Spark jobs and namespaces keep their link to their data plane instead of losing it.
    - **SSO Sign-In**: Fixed users who sign in through SSO being sent back to the login page about once a day.
    - **CSV Export**
      - Exported CSV files now start with a byte order mark, so Excel on Windows shows non-ASCII characters correctly instead of mojibake.
      - Large exports no longer restart the SQL service, and exporting or storing results no longer fills its disk with temporary files.
    - **Shared Worksheets**: Fixed the API letting any domain member list, rename, move or duplicate shared worksheets. **List** and **Manage** on Shared Worksheet are now enforced, and a refused call returns `403`. The console already enforced this.
    - **Compute Clusters**
      - Fixed deleting a compute whose driver was still starting hanging for about 70 seconds and then failing, leaving the compute in the list with nothing behind it.
      - A compute left behind on a data plane an admin has removed can now be deleted.
      - Saving or duplicating a compute no longer writes the masked `******` value over a stored secret, such as an S3 key or a credential in an environment variable, which left Spark unable to reach storage. A compute already saved that way needs its secret entered again, and duplicating one now asks for its secrets.
      - Environment variables and Spark configuration values on compute and Jupyter container forms can be locked as secrets again, and a Jupyter container that uses a stored secret opens instead of failing. Clearing a value and saving now asks for a value instead of removing the entry.
    - **SQL Editor**
      - Numeric results are sorted without losing precision.
      - Moving a worksheet or folder no longer leaves the source folder behind, and empty subfolders are kept.
      - Moving to **Shared** no longer drops a folder's contents, and a newly created folder appears in **Move to**.
      - Autocomplete keeps working when a schema lookup fails.
      - The Jupyter connection URL no longer contains the token twice.
      - The timer on a running query shows the real elapsed time, instead of adding the difference between your computer's clock and the server's.
      - The empty state keeps its action buttons visible when the result panel leaves the editor pane short.
    - **Data Catalog**: Catalog search returns `404 Not Found` before the first index run and `400 Bad Request` for a bad filter or page size, instead of `500 Internal Server Error`.
    - **Console**
      - After signing in, you return to the page you were on.
      - Opening a link to a domain you can't access now says so, instead of failing silently.
      - A compute's executor state is shown next to its driver state again.
      - Deleting a Marketplace application returns to the Marketplace list.
      - Copy actions work on installs served over plain HTTP, instead of doing nothing.
      - A tab, drawer, panel or table that fails to load no longer renames the browser tab to **Error**, and shows its error in place. Table maintenance also shows its **assign a catalog owner** notice again, and the Vault form's access-denied page has a way back.
    - **Spark Query Plan Redaction**: Fixed Spark drivers slowing down on jobs that run many queries or build large query plans, caused by the redaction of secrets in plan text added in `v3.18.0`. Secrets are still redacted. If you set `spark.redaction.string.regex=(?!)` to work around it, you can remove that setting after upgrading.
    - **Adding a Namespace**: Fixed a namespace added to the `namespaces` list in your Helm values being refused when assigned to a domain until the platform was restarted by hand, with an error that read as an access problem. The upgrade now rolls out the new list, and a namespace the platform doesn't know about returns a configuration error naming what to check. Installations that keep their database password in their own Secret can also reach computes in namespaces added this way.
    - **Admin Audit Log**: Fixed the admin audit log returning no rows when data access auditing is turned on.
    - **Access Tokens**: Fixed a custom expiry date being counted one day short in time zones where daylight saving starts at midnight, so choosing the next day created a token that never expired.
    - **Event Stream Settings**: Saving a change to a running event stream now shows the message asking you to stop it first, instead of reporting it on the **Name** field as a duplicate name.
  </BugFixes>

**Spark version:** [4.1.3-v3](./spark.md)
**Iceberg version:** 1.11.0-iomete-7

</Release>

<Release version="4.0.1" date="October 8, 2026">
  <Improvements>
    - **Access Tokens**
      - **Recognizable Tokens**: New access tokens start with `iomt_` and end with a checksum, so a mistyped or made-up token is rejected immediately. Existing tokens keep working unchanged.
      - **Shown Once**: A token's full value is shown only when it is created. After that, token lists show a masked form such as `iomt_ABC…XYZ`, and the copy action is removed. New tokens are stored only as a one-way hash.
      - **Create Form**: New tokens default to a 30-day expiry, or the longest preset the expiration policy allows. After creation, a warning reminds you to store the token, since it can't be shown again.
    - **Spark Applications**
      - **Run Retention Default**: Spark application runs are now kept for 60 days by default, then removed after being archived to Iceberg. Previously they were kept indefinitely. Change it with the `spark-application.retention-days` setting, where `0` keeps everything.
      - **Kubernetes Events**: Events are now processed in batches and deduplicated, which reduces database load.
    - **Event Stream Pod Sizing**: The CPU and memory of Event Stream pods can now be set with `services.cluster.eventStream.papyrus` and `services.cluster.eventStream.papyrusLoader`. Unset by default, which keeps the current sizes.
    - **MCP Server**
      - **Resource Defaults**: `services.mcpServer.resources` defaults were raised to requests of `256Mi` / `250m` (was `128Mi` / `50m`) and limits of `2Gi` / `2` CPU (was `512Mi` / `500m`).
      - **Faster Column Profiles**: `execute_column_profile` answers range columns from Iceberg table metadata instead of scanning the whole table.
    - **SQL Editor**
      - **Compact Query History**: Query history shows one compact row per query, with status, start time, duration, SQL and query ID. Status filters moved to the top left, next to an expandable search.
      - **Shortcut Hints**: Run shortcuts show keyboard icons instead of text labels.
      - **Database Explorer**: Expanding a tree node shows a loading spinner, and a reopened branch refreshes in the background instead of reloading.
    - **Console**
      - **Data Planes Graph Refresh**: The Data Planes graph view has a **Refresh** button, including in fullscreen.
      - **Storage Config Details**: Storage configs have a read-only details page with location, access, tags and audit information. Credentials stay hidden.
      - **Documentation Links**: Data Catalog **Favorites**, **Namespace quotas** and **Recently Viewed** link to their guides.
      - **Data Security Policy Form**: Timezone sits next to the validity period, and the Users and Groups search moved into the picker popup.
      - **Data Security Policy Details**: Access, Masking, Row Filter and Tag policies now have a read-only details page, separate from the edit form. Open a policy from the list to view it, and use **Configure** to edit.
      - **Namespace Quotas**: Quota metrics are sorted alphabetically.
      - **Maintenance Properties**: The property picker shows each property's description, default and source in separate sections.
    - **JVM Diagnostics**: `jcmd` and `jmap` are now available in the platform service containers for heap dumps and JVM troubleshooting.
    - **Security**
      - **Domain Permissions**: Docker image and tag alias endpoints, Spark job file uploads and catalog table registration now require access to the domain and the matching permission. Before, any signed-in user could call them.
      - **Token Sign-In**: A failed token sign-in no longer reveals whether the username exists.
      - **CVE Fixes**: Resolved high-severity CVEs in the console's bundled JavaScript dependencies. No change in behavior.
  </Improvements>

  <BugFixes>
    - **Compute Clusters**: Fixed the driver of a compute cluster exiting and dropping every session after a handful of executor failures within 24 hours. The cap (`spark.executor.maxNumFailures`) is now the larger of 100 and twice the maximum executors. A value set in the compute's Spark settings still wins. Single-node computes and Spark jobs are unchanged.
    - **Gateway Rate Limiting**: Fixed JDBC and Spark Connect users being rate-limited because of another busy user. Each JDBC session, Spark Connect token and browser session now gets its own allowance.
    - **Spark History Server**: Fixed the Spark History Server being restarted periodically after running out of memory.
    - **Storage Errors**: Storage failures now return their real status, such as `403` for a bucket the platform can't access, `404` for a missing bucket and `400` for a malformed endpoint, instead of a generic `500`.
    - **System Tokens**: Fixed intermittent `500` errors when the access token lifetime limit was set below 30 days.
    - **Namespaces**: Namespaces assigned to a domain before data planes existed now show their data plane.
    - **Data Planes**: Fixed the Data Planes page failing to load after upgrading from an older release, caused by leftover rows from before data planes existed.
    - **Live Updates**: Added a startup probe to the socket service, so live updates in the console recover more reliably when the platform is under heavy load.
    - **SQL Editor**: The Query History timer stops when a query finishes, instead of continuing to count.
    - **Spark Job Runs**: Running, retrying or aborting a run no longer briefly shows another run's details, metrics or events.
    - **Data Security Policies**
      - Searching **Groups** or **Users** on the policy form and pressing Enter now selects the match, such as `finance`, instead of the default `public` (every user) or `{USER}` entry that used to stay pinned at the top of the list.
      - Escape on a closed resource picker (Catalog, Database, Table or Column) cleared its selected values, including the seeded `*`.
    - **Resource Bundles**: On the **Resources** tab, Namespace links opened **General Info**, and streaming jobs opened as job templates. Both now open the right page.
    - **MCP Server**
      - An abandoned tool call, such as a column profile, now stops when the client disconnects, instead of continuing to run.
      - `sample_table` is now rate-limited like the other query tools.
    - **Navigation**
      - After a page crashed, moving to another page from the sidebar now recovers without a browser reload.
      - A crash in a settings page or in the header breadcrumb no longer hides the sidebar or settings menu.
      - Leaving a missing table's details page returns to where you came from, such as the SQL Editor.
      - Switching tabs on an admin domain's details page clears the previous tab's search and filters.
    - **Error States**: More list and detail pages show the error when loading fails, instead of an empty list.
    - **Layout**: Fixed tooltips breaking words mid-word, a cut-off Data Plane search placeholder, and columns too narrow to read in the classification tag, access token and storage config lists.
  </BugFixes>

**Spark version:** [3.5.7-v7](./spark.md)
**Iceberg version:** 1.9.0-iomete-4

</Release>

<Release version="4.0.0" date="September 30, 2026">
  <NewFeatures>
    - **Multi-Cluster Support**: IOMETE is now split into one control plane and one or more data planes. The control plane hosts the console and shared services. Each data plane runs your workloads, such as compute clusters, Spark jobs and Jupyter containers, with its own storage.

      <Img src="/img/getting-started/release-notes/4.0.0/data-plane-topology.png" alt="Data Planes graph view showing the control plane connected to three data planes, each with its address, connection status, and CPU and memory usage" maxWidth="1000px" centered />

      - **Data Plane Administration**: A new **Data Planes** admin page shows every data plane connected to the control plane, with its status, version, and CPU and memory quota usage.
        - Data planes that can't be reached still appear, without usage figures.
        - `GET /api/v1/admin/multi-cluster/data-planes` lists all data planes through the API.
        - `GET /api/v1/admin/multi-cluster/data-planes/{id}` returns one data plane with a per-namespace quota breakdown.

        <Img src="/img/getting-started/release-notes/4.0.0/data-planes-table.png" alt="Data Planes admin page in table view, listing each data plane with its address, connection status, runtime version, CPU and memory usage, and creation time" maxWidth="900px" />

      - **Data Plane Topology**: The **Data Planes** admin page has a **Table / Graph** toggle. The graph draws the control plane and every data plane connected to it, with each plane's address, connection status, and CPU and memory quota usage. The graph can be expanded to fullscreen.

      - **Remote Workloads**: Computes, Spark jobs and Jupyter containers can be created on a named data plane. Each workload uses its own plane's catalog, metastore and storage. Its Spark UI, Spark History, metrics and pod logs stay available from the console.
      - **Data Plane in Resource Lists**: Compute clusters, Spark job templates, streaming jobs, Spark applications and Query Monitoring now show a **Data plane** column or detail row.
        - Namespace pickers group namespaces under their data plane, so the same namespace name on two data planes is no longer ambiguous.
        - Namespace filters pick the data plane and namespace in one control, with an **All namespaces** row for each data plane.
      - **Health Check by Data Plane**: The platform health page groups services into **Control plane services** and **Data plane services**, with one collapsible group per data plane. Live updates are matched per service and data plane, so one plane's data no longer affects identically named services on another.
      - **Plane-to-Plane Trust**: Calls between a control plane and its data planes are verified with a shared trust secret and routed through each side's gateway. The control plane generates the secret on install and keeps it across upgrades.
      - **Active-Active Control Planes**: For high availability, you can now run two control planes side by side behind a load balancer, sharing the same HA database.

      To install a control plane without its own data plane, see **Control Plane Without a Bundled Data Plane** under **Installation and Helm** below.
    - **SQL Editor V2**: A rebuilt SQL Editor and Query Monitoring that run queries over Arrow Flight, instead of a JDBC connection held open inside the service.
      - **Large Results**: Spark writes results straight to object storage, so a large result no longer risks taking the service down.
      - **Restart-Safe Queries**: Query state lives in the database, not in memory. Running queries survive a restart of the SQL service, and stale queries are picked up automatically.
      - **Multi-Statement Execution**: Added support for running highlighted statements or an entire worksheet in sequence. Execution stops at the first error, skips remaining statements, and can be stopped manually.
      - **Result Tabs**: Added a separate result tab for each submitted statement, with its own table, chart, SQL view, and CSV export.
      - **Pinned and Named Results**: Added result-tab renaming and pinning. Pinned tabs and their names persist across subsequent runs, page reloads, and devices while the underlying results remain available.
      - **Restoring Results**: Added restoration of the latest run's result tabs when reopening a worksheet or refreshing the page. Unsubmitted statements do not resume automatically.
      - **Refreshing Individual Results**: Added a Refresh action to rerun a result tab's original SQL without rerunning the worksheet. The result updates in place, preserving its name and pin.
      - **Keyboard Shortcuts**: Added shortcuts for running all statements, opening run options, and collapsing, repositioning, or expanding the results panel to fullscreen.

      <Img src="/img/user-guide/sql-editor/multi-statement/overview.png" alt="SQL Editor with three selected statements, named result tabs, a pinned Cities tab, and country comparison results" maxWidth="900px" />

      See [Running Queries](/resources/user-guide/sql-editor/running-queries#running-multiple-statements) and [Query Results & Settings](/resources/user-guide/sql-editor/query-results) for execution options and result-tab controls.

      Turn it on with the `sqlEditorV2` feature flag. Before you do:

      - Update compute clusters to Spark image `3.5.7-v4` or later (Spark 4.x included). Queries on an older image fail with a message naming the image to update to.
      - Create the [query archive system table](/user-guide/system-tables#query_archive). Query history older than the monitoring window is archived there. The SQL Editor works without it, but archival does not.

      Existing queries and APIs keep working. The only addition is a new `PENDING` status for a query that is accepted but not yet started on the compute.
    - **Automated Table Maintenance `BETA`**: IOMETE now maintains Iceberg tables in the background. As tables take writes, small files, old snapshots and orphan files pile up, which slows queries and raises storage costs.
      - **Only Where Needed**: IOMETE detects which tables changed and checks them against health thresholds. It then runs compaction, snapshot expiry, manifest rewrites or orphan file cleanup only on the tables that need it, instead of on a fixed schedule.
      - **Catalog and Table Settings**: Enable maintenance and set defaults per catalog, then override them per table if needed.
      - **Run History and Metrics**: Each run records before-and-after metrics, so you can check that a table actually got healthier. Any operation can also be triggered manually.

      <Img src="/img/user-guide/table-maintenance/table-history-list.png" alt="Table Maintenance tab with maintenance enabled, listing completed and failed runs with their operation type, reason, retries, duration, and status" maxWidth="900px" />

      See [Table Maintenance](/user-guide/table-maintenance/overview) to set it up, and [How We Built Automated Table Maintenance](/blog/how-we-built-automated-maintenance) for the design behind it.
    - **Comet Execution Engine**: Compute clusters have a new **Query acceleration** toggle that runs queries through the Apache Comet native execution engine. Off by default, so existing computes are unchanged.

      <Img src="/img/getting-started/release-notes/4.0.0/query-acceleration.png" alt="Query acceleration toggle on a compute cluster, which runs Spark SQL through the Comet native engine" maxWidth="900px" />
    - **Encrypted Secret Storage**: Platform secrets are now stored in the database instead of in Kubernetes Secrets, encrypted with AES-256-GCM and scoped per domain.
      - Existing Kubernetes secrets, including Vault login credentials, are migrated on upgrade.
      - The encryption key is generated at install time and kept across every later upgrade.
    - **Feature Flags**: Feature flags turn a feature on or off at runtime, without a redeploy. Admins manage them under **Administration → Feature Flags**, and each flag applies platform-wide. See [Feature Flags](/user-guide/feature-flags/overview) for the available flags and how to manage them.

      <Img src="/img/user-guide/feature-flags/feature-flags-list.png" alt="Feature Flags page listing the Secrets V2, LDAP group inheritance and SQL Editor V2 flags with their status and description" maxWidth="900px" />
    - **Managed MCP Server `BETA`**: IOMETE ships a Model Context Protocol (MCP) server as a data plane component. AI agents in MCP clients such as Claude Code, Codex and Devin use its 17 tools to find and describe tables, run SQL, inspect query plans, preview rows and profile columns. A ready-made `discover-then-query` prompt guides them through the workflow.

      <Img src="/img/getting-started/release-notes/4.0.0/mcp-tools.png" alt="An MCP client listing the 17 IOMETE MCP tools, from whoami and list_tables to run_query and execute_column_profile" maxWidth="700px" />

      - **Enabling the Server**: The server is disabled by default. To enable it:
        - Set `features.mcpServer.enabled: true`.
        - Set `services.mcpServer.urls.public` to the address users reach IOMETE at.
        - Add that host to `authentication.redirectUrlWhitelist`.
      - **Runs as the Signed-In User**: Tool calls use the user's own IOMETE access, so the same access policies apply as in the SQL Editor. SQL that changes data isn't allowed by default, and administrators can allow it with `services.mcpServer.statementPolicy`.
      - **Access**: The **Use MCP Server** permission (`mcp/use`) on a role grants access per domain.
        - The admin user created at installation, Domain Managers and domain owners already have access.
        - On upgrade, IOMETE adds the permission to existing `account-admin` roles. Other roles, including `default`, don't get it, so grant it on a role for other users.
        - A new grant can take a short while to apply.
      - **Sign-In**: Users sign in with their IOMETE login over OAuth, or connect with a personal access token.
      - **Data Catalog Sync**: `search_tables`, `describe_table`, and `plan_column_profile` read the data catalog. Schedule the [Data Catalog Sync](../../../open-source-spark-jobs/catalog-sync.mdx) job, because without a recent run they can return stale data or miss new tables.
      - **Safeguards**: Cancelling a query and running a heavy column profile each need explicit confirmation. Running queries, explaining queries, and running column profiles are rate-limited per user.
      - **Paging**: `list_namespaces`, `list_tables`, `search_tables`, and `get_query_result` return data in pages. Pass `pagination.next_cursor` as `cursor` to get the next page. A query result can be paged up to 10,000 rows when its SQL ends with a `LIMIT`.
      - **Audit**: MCP tool calls are recorded in the `platform_event_logs` system table. Records are written only when the table exists, and it isn't created automatically. See [System Tables](/user-guide/system-tables).
      - **Database**: If you manage databases yourself, create `<prefix>mcp_db` before enabling the server and give the platform database user full access to it. IOMETE creates it on install and upgrade when `database.adminCredentials` is set. The server keeps its OAuth sign-in state there.
      - **Network and Certificates**
        - Cloud-hosted clients need the public address (`services.mcpServer.urls.public`) to be reachable from the internet.
        - Browser-based MCP clients aren't supported.
        - If a private certificate authority issues the certificate for the public address, provide its CA bundle in `services.mcpServer.iometeTls`. Without it, the MCP server might fail to connect to IOMETE.
    - **Recently Viewed**: Added a **Recently Viewed** tab to the Domain Dashboard, so users can quickly return to resources they opened recently. It covers **Compute Clusters**, **Jupyter Containers**, **Spark Job Templates and Runs**, **Streaming Jobs**, **Resource Bundles**, **Event Streams** and **Data Catalog**.

      <Img src="/img/getting-started/release-notes/4.0.0/recently-viewed.png" alt="Recently Viewed tab in Domain Dashboard" centered style={{ marginTop: "16px" }} />

  </NewFeatures>

  <Improvements>
    - **Installation and Helm**
      - ⚠️ **Chart Changes for 4.0**: Several feature flags are no longer configurable.
        - Always on: `jobOrchestrator`, `onboardComputeRas`, `onboardSparkJobRas`, `onboardWorkspaceRas` and `onboardNamespaceMappingRas`.
        - ⚠️ **Upgrading With RAS Flags Off**: If the four `onboard*Ras` flags were off before the upgrade, existing compute clusters, Spark jobs and namespaces aren't in any resource bundle. After the upgrade the console hides them from every user, admins included. Nothing is deleted. Run the [ras-onboarding job](https://github.com/iomete/iomete-marketplace-jobs/blob/main/ras-onboarding/README.md#upgrading-from-3x-to-40) with `NAMESPACE`, `COMPUTE` and `SPARK_JOB` for each domain to bring them back. Workspaces need no migration: with `onboardWorkspaceRas` off, only the built-in Personal and Shared workspaces exist, and they aren't stored in bundles.
        - Removed: `emailNotifications` and `enableAutomatedMaintenance`. Email notifications and automated Iceberg table maintenance are always available.
      - **Credential Changes Apply on Upgrade**: When you change database or object storage credentials, or the `namespaces` list, in your Helm values, `helm upgrade` now restarts the affected services. The new values take effect without a manual pod restart. Credentials read from your own existing Secrets aren't covered. Restart the services yourself after rotating them.
      - **Spark Connect Service Port**: Arrow Flight SQL and Spark Connect traffic now has a dedicated service port on `iom-gateway`, fixing connectivity issues for customers using Spark Connect or SQL Editor V2 through the gateway.
      - **Control Plane Without a Bundled Data Plane**: A control plane can be installed on its own and have its data planes added afterwards. By default, the install still brings up its own data plane and registers it as `default`.

        ```yaml
        # Helm values
        defaultDataPlane:
          enabled: true   # default
        ```
      - **Reusing Existing Secrets**: Installs can now use Kubernetes Secrets you already have for their encryption keys and system tokens, instead of generating new ones. This lets two control planes share the same keys, for example in an active-active setup. If you don't set anything, IOMETE generates them as before.
      - **Startup Probe Configuration**: Administrators can now tune control plane startup probe timings via Helm values, allowing customization for environments with slower startup times.
    - **Spark Applications**
      - ⚠️ **Priority-Based by Default**: New Spark jobs created in the console now default to the `Priority-Based` deployment flow. See [Job Orchestrator](/user-guide/spark-jobs/job-orchestrator#how-to-enable).
        - The **Deployment Flow** and **Priority** fields are always shown, instead of in a collapsed **Advanced settings** section.
        - Existing jobs and streaming jobs keep their current flow.
        - Jobs created through the API still default to `LEGACY`.
      - **Run Retention**: Spark application run history can now be automatically cleaned up to keep the database lean. By default, runs are kept indefinitely. Set `spark-application.retention-days` to delete runs older than the specified number of days.
      - **Unresolved Runs**: A run whose Kubernetes resource disappeared without a final event is recorded as `UNKNOWN` rather than `FAILED`, so a run that finished cleanly is no longer reported as a failure.
      - **Named Container Ports**: Spark driver pods now declare named container ports, allowing protocol detection and service discovery by name.
    - **Database**
      - ⚠️ **Metastore Connection Pool**: The metastore's database connection pools are now sized per install and keep far fewer connections open while idle. Plan for at most `3 x maxPoolSize + compactorMaxPoolSize + 2` connections per metastore, and raise `maxPoolSize` if metadata requests time out under heavy load.

        ```yaml
        # Helm values
        services:
          metastore:
            connectionPool:
              maxPoolSize: 10            # default (was 67 across pools), per main pool
              compactorMaxPoolSize: 5    # default
              minimumIdle: 1             # default (was 10)
        ```
      - **Upgrades Across a Shared Database**: A cluster running an older version now starts against a database that another cluster has already upgraded, instead of refusing to start, so clusters sharing a database can be upgraded one at a time.
      - **Standby Reads**: Reads that tolerate slightly stale data, including platform health history, Ranger policy downloads and audit log browsing, can be sent to a read-only standby of the same database. By default, `readHost` is empty and every read goes to the primary as before.

        ```yaml
        # Helm values
        database:
          readHost: ""       # default: empty, all reads go to the primary
          readPort: ""       # optional, when the standby answers on another port
          readUser: ""       # optional, read-only login
          readPassword: ""   # optional
        ```
      - **Connection Pooler Support**: You can point the platform at a connection pooler. Database schema upgrades can't run through a pooler, so they still connect directly through `directHost`. By default, `directHost` is empty and falls back to `host`, so installs without a pooler are unaffected.

        ```yaml
        # Helm values
        database:
          host: pgbouncer.example.internal
          directHost: ""   # default: empty, falls back to host
        ```
    - **Console**
      - **Redesigned Console**: Every page of the console has a new design. Navigation, page headers, breadcrumbs, forms, dialogs, filters and tables share one look in both the light and dark themes.
        - Tables let you pin a column, drag columns into a new order, and show or hide them from **View settings**.
        - The console remembers each table's column order and visibility.
      - **Theme Switcher**: Added **Light**, **Dark**, and **System Preferences** options under **Theme** in the user menu. Changes apply immediately and are saved in the browser. **System Preferences** follows the operating system's appearance automatically. See [Changing the Console Theme](/resources/user-guide/theme-switcher).

        <Img src="/img/user-guide/theme-switcher/theme-menu.png" alt="Console user menu with System Preferences, Light, and Dark theme options" maxWidth="518px" />

      - **Failed Loads Report the Error**: A table, tree or picker that fails to load now shows the error with a **Retry** action. Before, it showed an empty "No results" state, so a failed request looked like an empty resource.
        - This covers the Data Explorer, Kubernetes events, compute activity and the worksheet folder tree.
        - It also covers the pickers for computes, resource bundles, namespaces, node types, volumes, images, domains, users, groups and classification tags.
      - **Forms**
        - Optional fields are marked **(optional)**.
        - Validation errors appear directly under the field, instead of below its description.
        - Every create and edit page and drawer uses the same **Create** / **Configure** naming.
        - Duplicate environment variable and Spark configuration keys are rejected before save, instead of one being picked silently.
    - **Monitoring**
      - **Platform Health**: The health page now reports the Event Stream service.
        - Its 48-hour history is kept in the database, so it survives pod restarts and deploys.
        - Its readiness check includes the database, instead of reporting every service healthy during a database outage.
        - Background jobs that poll the database pause while it's unreachable, instead of retrying at full rate.
      - **Namespace Quotas**: Namespace quotas are now shown as a table, replacing the previous card view.
        - **Administration → Monitoring → Namespace Quotas** lists every namespace across all data planes, grouped by data plane.
        - Each namespace shows quota usage per workload type (Spark job, Notebook, Compute): the current and maximum value, a utilization bar, and a status of **Normal**, **Near limit** (60% or more) or **Exhausted** (80% or more).
        - You can search the list, or filter it by status or data plane.
        - Domain users see the same table on the **Namespace quotas** tab of the domain home page. The tab shows a warning icon when a quota is critical.

        <Img src="/img/user-guide/namespace-quotas/home-tab.png" alt="Namespace quotas tab on the domain home page, grouped by data plane, with status filters and per-workload quota usage" maxWidth="900px" />
    - **SQL Editor and Query Monitoring**
      - **Appearance**: Added settings for the editor color scheme, font family, font size and statement block highlighting. See [Customizing Editor Appearance](/resources/user-guide/sql-editor/query-results#customizing-editor-appearance).
        - The light or dark variant of the selected scheme follows the Console theme.
        - Changes preview immediately and are kept when you click **Save**.

        <Img src="/img/user-guide/sql-editor/multi-statement/appearance.png" alt="SQL settings Appearance tab with editor colour scheme, font family, font size and block highlight options" maxWidth="560px" />
      - **Faster Stale Query Detection**: A query left behind by a stopped compute is detected in far less time than the previous ten to fifteen minutes.
      - **Clearer Recovery Messages**: A query the compute no longer knows about, and a result fetch that fails mid-stream, now report what happened instead of a raw I/O error. An incompatible cluster error also names the Spark image required for SQL Editor V2.
      - **Results After Compute Stops**: A completed query's results open from a worksheet even when its compute has since been stopped.
      - **Query Result Retention**: The default query result archival retention is now 8 days and can be changed in **System Config**. It was previously fixed.
    - **Roles and Permissions**
      - **Shared Worksheets and Git Repositories**: The default role can now read shared worksheets and the git repository tree. Both permissions previously sat only on the account admin role, so ordinary domain members saw neither area.
      - **Event Stream Creation**: Event Stream creation can be granted through a role on installations still using the role-based permission model, and is granted to the default role.
      - **Node Types and Volumes**: Any signed-in user can now list the platform's node types and volumes through `GET /api/v1/node-types` and `GET /api/v1/volumes`. Both catalogs were previously visible only to admins or one domain at a time.
      - **Resource Bundle Permissions**: You now add members to a resource bundle in a single drawer, instead of nested drawers. Choose the users and groups, set one shared permission set, and save.
        - Every permission and resource type has a plain-language description.
        - Users and groups that already have access to the bundle are left out of the member pickers.
    - **Git Repositories**
      - **Hidden Token Values**: Git access tokens are no longer returned by the API or shown in the console, and the copy option is removed. When editing a token, leave the field blank to keep the current value.
      - **Deleting Repositories**: Git repositories can now be deleted from the SQL Editor sidebar by users with the **Manage Git Repository** permission.
      - **Linking Your Own Token**: Users without that permission can now link their own token to a repository from its **Configure** drawer. A deleted linked token now reports as not configured.

      See [Git Repository Worksheets](/user-guide/sql-editor/collaboration#git-repository-worksheets).
    - **Security**
      - **Gateway Rate Limiting**: Added per-client rate limiting on the gateway. Personal access token callers are rate-limited by token instead of by IP address.
      - **CVE Fixes**: Resolved critical and high-severity CVEs in the backend services and in the Jupyter notebook, Typesense, Hive Metastore and job orchestrator images. No change in behavior and no migration required.
    - **Storage**
      - **Generic S3-Compatible Storage**: A single `s3_compatible` storage block replaces the MinIO-specific and Dell ECS-specific ones, so any S3-compatible endpoint can be configured without choosing a vendor. The old keys still work.

        ```yaml
        # Helm values
        storage:
          bucketName: "lakehouse"
          type: "s3_compatible"
          s3CompatibleSettings:
            endpoint: "https://s3.example.com"
            accessKey: "admin"
            secretKey: "password"
            # or read the secret key from an existing Secret instead:
            # secretKeySecret:
            #   name: storage-credentials
            #   key: secret-key
        ```
      - **Storage Region**: An optional `storage.region` now applies to every S3 request, from every catalog, the default catalog and query result storage.
        - This lets an install on MinIO attach catalogs backed by an AWS S3 bucket outside `us-east-1`.
        - If it's unset (the default), AWS installs keep using `cloud.region`, and MinIO and Dell ECS keep `us-east-1`.
    - **Data Governance**
      - **Classification Auto-Approval**: Data Security and Audit Managers can now approve their own classification requests on submission, using the **Auto-approve this request** checkbox in the request form or `autoApprove=true` in the API. See [Auto-Approving a Request](/user-guide/data-catalog/classification-tags#auto-approving-a-request).

        <Img src="/img/data-catalog/assign-modal-auto-approve.png" alt="Assign classification dialog with the Auto-approve this request checkbox selected" maxWidth="490px" />

      - **Audit Data from Iceberg**: The audit page now reads from Iceberg tables instead of Ranger ORC files, fixing a timeout issue that occurred as audit data grew.
      - **Data Explorer Table Details**: The Data Explorer table list is served by the data catalog, so **Size** and **Number of files** show real values instead of always reporting zero.
    - **Docker Registry Credential Management**: New API endpoints for managing Docker registry credentials. Update credentials with `PUT /api/v1/admin/docker/registries/{id}` and view registry details with `GET /api/v1/admin/docker/registries/{id}`.
    - **Administration Console**
      - Role descriptions are shown in the assign-role pickers for users and groups, and on the role page.
      - The custom LDAP user and group filter fields expand to a fullscreen editor.
      - Classification request columns were reordered and widened so the catalog, schema, table and column values are readable.
      - SSO provider cards are clickable across their whole surface.

  </Improvements>

  <BugFixes>
    - **Security Hardening**
      - ⚠️ **REST Catalog Configuration**: The Iceberg REST catalog's `/v1/config` endpoint no longer returns server-side credentials, including the database password and S3 access keys, to Spark clients.
      - **Catalog Reads**: Catalog read responses now mask the access key and endpoint in addition to the secret key.
      - **Error Responses**: Unexpected errors no longer return stack traces and raw exception messages to API clients in production.
      - **Token Validation**: Refresh tokens are verified against the signing key before new tokens are issued, and each environment now signs with its own key, so a token minted in one environment is no longer accepted by another.
      - **Forced Password Change**: A user changing a temporary password can no longer set it to the value it already had.
    - **Spark Applications**
      - **Run Status**: Fixed successful Spark applications being reported as `FAILED` with `driver pod not found` when the driver pod was removed right after it finished. This could make external schedulers rerun completed work.
        - The final status now comes from the driver's own terminal state.
        - A real failure keeps its original error, instead of the generic message.
      - **PySpark Memory Overhead**: Switched to 40% PySpark memory overhead, fixing frequent compute restarts caused by out-of-memory conditions in PySpark workloads.
      - **Spark History Server**: Fixed the Spark History Server failing to start after upgrade and deleting finished job history at startup due to invalid chart settings.
      - **Custom Tags on Suspend**: Fixed custom resource tags being lost when suspending a Spark job.
    - **Scheduled Spark Jobs**
      - **Cron Schedules**: Fixed Priority-Based Spark jobs running on the wrong schedule. A seconds field was prepended to standard five-field cron expressions, so a job scheduled daily ran monthly.
      - **Suspend and Resume**: Fixed suspending a job writing the Kubernetes resource before the change was committed, which could leave the resource suspended permanently.
      - **Finished Runs**: Runs that had already completed on the job orchestrator no longer show `waiting in queue`.
      - **Orphaned Runs**: Runs interrupted by a job orchestrator worker failure are now marked failed automatically after some time, instead of staying `Running`.
      - **Aborted Runs**: Aborting a run from the Spark Applications list now emits a status change, so the list updates without a manual refresh.
    - **Identity and Sign-In**
      - **Login With Multiple Identity Replicas**: Fixed intermittent login failures when `iom-identity` runs more than one pod. Single-use authorization codes were held in each pod's own memory, so a code issued by one pod could not be redeemed by another. They are now stored in the database.
      - **Identity Service Stability Under Load**: Fixed `iom-identity` running out of memory and restarting under load, when audit logging was slow or many Ranger policies were downloaded.
      - **Distributed Locking for Onboarding**: Added distributed locking to domain onboarding and Typesense collection creation, fixing a race condition where simultaneous onboarding in multi-replica identity deployments could corrupt state.
      - **Malformed Access Token**: Fixed users getting stuck when the browser held an access token that couldn't be decoded. Such a token is now treated as expired, and the user is sent to sign in.
      - **Sign-In Redirect**: Removing the authorization code from the URL after sign-in dropped the `?` separator, corrupting any remaining query parameters on the destination page.
      - **Spark UI Bearer Tokens**: Fixed programmatic requests to Spark UI and Spark History URLs being redirected to the login page. The proxy now also accepts `Authorization: Bearer <token>`.
      - **Spark UI Session Refresh**: Fixed users being redirected to the login page when opening Spark UI, Spark History, or Grafana after their access token expired. The proxy now refreshes expired session tokens automatically.
    - **SQL Editor**
      - **Query Ownership**: Six query endpoints, including status, cancel, CSV export and batch status, now check who owns the query.
      - **Query Cancellation**: Fixed cancelling a running query hanging until the caller gave up, leaving the query stuck in `RUNNING`.
      - **SQL Scripting**: Fixed `BEGIN … END` blocks being split into separate statements when saving schedules, and fixed compound scripts returning empty results through the Arrow execution path.
      - **Null Values**: A SQL `NULL` is returned as `null` instead of the key being omitted.
      - **Sorting**: An explicit sort in query monitoring is now applied, instead of results always coming back ordered by end time.
      - **Arrow Connection String**: The Arrow Flight JDBC connection string on a compute's Connections tab uses the `{access_token}` placeholder instead of `{password}`, matching every other connection string.
      - **Query Monitoring User Filter**: The user filter was enabled only for the domain owner. It is now available to anyone who can manage domain members.
      - **Worksheet Repository Tree**: The SQL Editor repository tree refreshes after you create, check out a branch of, or delete a repository.
    - **Iceberg and Catalogs**
      - **Complex Column Types**: The table schema endpoint serializes struct, list and map columns through the Iceberg schema parser, instead of a form clients could not read.
      - **Catalog Storage Settings**: Per-catalog storage settings are sent as configuration defaults instead of overrides, so a client's own setting is no longer replaced. A catalog without its own credentials falls back to the installation's storage credentials, instead of sending none.
      - **Unknown Identifiers**: Data catalog lookups for a catalog, namespace, table, column or bookmark that does not exist return `404` instead of `500`.
      - **Enterprise Catalog Spark Properties**: Fixed enterprise catalogs missing essential S3 and Iceberg Spark properties, which could cause query failures.
      - **Enterprise Catalog Option**: The Enterprise catalog type is hidden when the feature is disabled, instead of failing on create with a "Bad input" error.
      - **Spark Catalog Tabs**: The **Domain permissions** and **Maintenance** tabs were enabled for every Admin Portal user and then failed with a `403` on open. They are now gated on the roles the backend enforces, with an access-denied tooltip.
    - **Platform Services**
      - **Stable Pod Identity Across Upgrades**: Fixed an issue where every pod restarted on each Helm chart revision, even when nothing in its spec changed. Upgrades now only restart pods whose configuration actually changed.
      - **Startup Resilience**: Data plane services retry the settings read they perform at startup when the Kubernetes API is briefly unreachable, instead of giving up and failing to start.
      - **Event Stream Storage**: Fixed Event Stream pods failing to start without pre-provisioned storage by always mounting `/event_stream` with an `emptyDir` fallback.
    - **Data Catalog**
      - **Owner and Description Edits**: Adding or removing a table owner, and editing a table description, no longer revert when you switch tabs or open another table.
      - **Snapshots and Search**: A table whose snapshot summary is missing or malformed no longer breaks the Snapshots tab, and a table with a blank owner entry no longer breaks the search result cards.
      - **Classification Lists**
        - Classification tags and requests are cached separately for the administration and domain views, so the two lists no longer show each other's data.
        - Creating a classification tag with a name that already exists now reports the conflict on the field, instead of failing silently.
    - **Administration Console**
      - **Domain Members**
        - Deleting a domain member silently failed, because it called an endpoint that returned `404`.
        - Add and delete are now disabled, with an explanation, for users who can't manage members.
        - A member search containing `&`, `#` or `+` corrupted the request and dropped the group filter.
      - **Node Types and Volumes**: The admin lists no longer show a single domain's node types and volumes after navigating from a domain.
  </BugFixes>

  <Deprecations>
    - ⚠️ **Legacy Pre-Resource-Bundle Screens**: Removed from the console: the older Compute, Jupyter Containers and Namespaces screens, the legacy worksheet tree sidebar, and the deprecated Docker Images API. Still available behind their existing flags: Secrets V1, and the Domain roles and members screens for installations without domain-level bundle authorization.
    - **Admin Namespaces Page**: The **Namespaces** item in the admin sidebar now opens **Data Planes**, where namespaces are listed per data plane.
    - ⚠️ **Jupyter Kernels**: The deprecated Jupyter Kernels functionality has been removed. Jupyter Containers is now the primary service for working with Jupyter notebooks.  
    - **Pod Templates**: Pod templates are no longer created by the data plane chart. They remain in the previous chart for backward compatibility, so existing legacy scheduled jobs keep running.
  </Deprecations>

      **Spark version:** [3.5.7-v7](./spark.md)
      **Iceberg version:** 1.9.0-iomete-4

</Release>

<Release version="3.19.2" date="November 23, 2026">
  <Improvements>
    - **Gateway Rate Limiting**: Requests with no credential now have their own rate-limit pool, so anonymous traffic can no longer use up signed-in users' allowance.
      - Set these limits under `services.gateway.rateLimit.unauthenticated` (`rate`, `burst`, `zoneSize`).
      - The defaults (`250r/s`, burst `250`) match the existing shared limit, so upgrades change nothing.
      - Anonymous requests are counted per caller IP address. Behind a proxy or load balancer, that is the proxy's address, so all anonymous traffic through it shares one allowance.
    - **Platform Security Updates**: Resolved critical and high-severity CVEs in the third-party libraries used by the IOMETE backend services, and in the console, gateway, rate limiter, socket, Hive Metastore, Typesense, Spark Operator, Spark submit service, job orchestrator, job orchestrator metrics exporter, event stream loader, Arrow Flight proxy and Jupyter notebook images. No change to features, APIs or configuration.
      - The Spark submit service image is now set with `services.sparkOperator.submitService.imageVersion`, which defaults to `1.0.8`.
      - The `spark-version` label that the Spark submit service sets on driver pods now reads `3.5.9`, instead of `3.5.7-IOMETE`. If you select pods by this label, update your selectors.
  </Improvements>

  <BugFixes>
    - **Gateway Rate Limiting**: Fixed JDBC and Spark Connect users being rate-limited because of another busy user. Each JDBC session, Spark Connect token, personal access token and browser session now gets its own allowance.
    - **Arrow Flight Proxy**: Credentials no longer appear in the proxy logs, and Spark errors are no longer reported as the compute being unreachable. This applies only when `features.sparkProxyForArrowFlight.enabled` is on.
  </BugFixes>

      **Spark version:** [3.5.9-v1](./spark.md)
      **Iceberg version:** 1.12.0-iomete-3

</Release>

<Release version="3.19.1" date="October 1, 2026">
  <NewFeatures>
    - **Helm Chart Creates Cluster-Level Resources**: The data plane chart can now create the Spark Operator CRDs, the `lakehouse-service-account` with its Role and RoleBinding, and the Spark Operator webhook with its certificate, so you don't have to run `gencerts.sh` or `kubectl apply` them yourself before installing. See [Create Cluster-Level Resources](../install.md#create-cluster-level-resources).
      - Turn these on with `serviceAccount.create`, `crds.create` and `webhook.create`. All three are `false` by default.
      - If your Helm user lacks the permissions, a cluster administrator can create the resources from the chart instead.
      - Existing installations are not affected. The chart never takes over resources it did not create.
      - Helm creates the CRDs only on the first installation and never updates them. When a later release changes them, apply them yourself, as described in [Upgrading the CRDs](../install.md#upgrading-the-crds).
      - A new `serviceAccount.annotations` value adds cloud workload identity annotations to the service account.
  </NewFeatures>

  <Improvements>
    - **Service Startup Timeouts**: On busy nodes, some IOMETE services were restarted before they finished starting.
      - `iom-core`, `iom-sql`, `iom-cluster`, `iom-catalog` and `iom-rest-catalog` now get up to 120 seconds to start, instead of about 30.
      - `iom-identity`, `iom-health-check` and `iom-spark-connect-rest-client` had their own limit of about 350 seconds. They now use the same 120 seconds, so all these services follow one set of timings. If they restart during startup on slow nodes, raise `services.probes.startup.failureThreshold`.
      - A running service is now restarted only after about 60 seconds of failed health checks, instead of 30.
      - You can change these timings under `services.probes`.
    - **Higher Resource Requests**: Some IOMETE services now request more CPU and memory, so they start faster and stay available on busy nodes.
      - `iom-identity` now requests `2000m` CPU and `4000Mi` memory, up from `100m` and `500Mi`.
      - `iom-core`, `iom-sql`, `iom-cluster`, `iom-catalog` and `iom-rest-catalog` now request `300m` CPU, up from `100m`.
      - These are new chart defaults. If you already set your own requests for these services in your values file, your values still apply.
      - Check that your nodes have room before you upgrade. See the [install requirements](../install.md#essential-requirements-before-you-start).
    - **Lakehouse Role Permissions**: The `iomete-lakehouse-role` Role no longer lets IOMETE manage Kubernetes Roles and RoleBindings. No IOMETE service used this.
      - Whoever installs the chart, including the IOMETE operator, no longer needs the `escalate` and `bind` permissions.
      - This applies when the chart creates the Role (`serviceAccount.create: true`). If you created the Role yourself, the chart does not change it, and you can remove the `roles` and `rolebindings` rule from it.
    - **S3-Compatible Storage Setting**: A new `storage.type: s3_compatible` works with any S3-compatible storage, such as MinIO, Dell ECS or IBM Cloud Object Storage.
      - Set the endpoint and credentials under `storage.s3CompatibleSettings`.
      - `minio` and `dell_ecs` still work and behave the same as `s3_compatible`, so existing installations need no change.
  </Improvements>

  <BugFixes>
    - **Spark History Server Failed to Start**: In 3.19.0, the Spark History Server stayed in `CrashLoopBackOff` with the default settings.
      - Helm wrote large numbers from values files in scientific notation. The default `maxEventLogSizeBytes` of `524288000` reached Spark as `5.24288e+08`, which Spark cannot read.
      - Any value of 1,000,000 or more written without quotes in your own values file had the same problem.
      - Large numbers now reach the services as plain digits. The same fix applies to `jobRunCleanup.retentionPeriod` and `cleaner.maxNum`.
      - If one of these settings is not a positive whole number, `helm install` and `helm upgrade` stop with an error that names the setting.
    - **Job Orchestrator Database Password**: With `database.passwordSecret` set, the job orchestrator could not connect to its database. It still used the plain `database.password` value, which defaults to `iomete_pass`.
      - The job orchestrator now reads the password from `database.passwordSecret`, like the other services.
      - You no longer need the `services.jobOrchestrator.database.connectionUrlSecret` workaround, which stored the password a second time.
      - Installations that use `database.password` or `connectionUrlSecret` keep working as before.
    - **Private Registry Image Pull Secrets**: Setting `docker.imagePullSecrets` had no effect, so pulling images from a private registry failed with `ImagePullBackOff` unless you edited the service account manually.
      - With `serviceAccount.create: true`, the chart now adds these secrets to `lakehouse-service-account`, which both IOMETE services and Spark pods use.
      - The chart does not copy the secret. Create it in the release namespace and in every namespace listed under `namespaces`.
      - If you created the service account yourself, the chart does not change it. Keep adding the secrets manually, as described in [Private Docker Registry Authentication](/user-guide/k8s/private-docker-registry).
    - **Spark Connect Failed With Helm 4**: Installing or upgrading with Helm 4 failed on the `iom-spark-connect` SparkApplication with `spec.volumes in body must be of type array: "null"`.
      - Helm 4 applies resources server-side by default, and the chart wrote empty lists as `null` when the Java trust store was off, which is the default.
      - The chart now leaves these fields out when they are empty. Helm 3 was not affected.
    - **Spark Applications**
      - **Scheduled Job Updates**: Editing a scheduled Spark job could stop it from running. If the update failed, the job still showed as scheduled, but it no longer ran.
        - This affected jobs on the **Legacy** deployment flow. IOMETE deleted the job's schedule in Kubernetes before redeploying it, and a failed redeploy left it deleted.
        - Edits that keep the job in the same namespace now update the schedule in place. If the update fails, the job keeps running on its previous schedule.
        - Other edits are not covered yet. If an update fails while you move the job to another namespace, change it to a manual or streaming job, or switch it to **Priority-Based**, check that the job is still running on schedule and save it again if it isn't.
      - **Blank Job Schedules**: A scheduled Spark job could be saved with an empty schedule, or one made only of spaces.
        - Saving now fails for these, and also for a schedule with spaces at the start or end, such as `" 0 * * * *"`.
        - If you create jobs through the API, trim the schedule before you send it.
    - **Spark History Error Messages**: When the Spark History Server returned a server error, the browser showed internal error details from the backend.
      - It now shows "Spark history is temporarily unavailable. Please try again shortly." instead.
      - Other responses are unchanged.
    - **Domain Members List Stuck on the First Page**: On **Admin Portal → Domains → _domain_ → Members**, moving to another page did nothing. The pager advanced, but the list kept showing the same first members.
      - The console sent the page number twice in the same request, and the server used the first one, which was always the first page. Changing the page size had the same problem.
      - Paging, the page size selector and the **Users**/**Groups** filter now work together.
  </BugFixes>

  <Deprecations>
    - **MinIO and Dell ECS Storage Settings**: `storage.minioSettings` and `storage.dellEcsSettings` are deprecated. Use `storage.s3CompatibleSettings` instead. The old settings still work when `s3CompatibleSettings` is not set.
  </Deprecations>

      **Spark version:** [3.5.7-v7](./spark.md)
      **Iceberg version:** 1.9.0-iomete-4

</Release>

<Release version="3.19.0" date="August 24, 2026">
  <NewFeatures>
    - **Ephemeral Storage Reservation for Volumes**: Added a new **Reserve capacity on the node** option for `EMPTY_DIR` volumes. When enabled, the Kubernetes scheduler reserves ephemeral storage on the node for the executor pod, ensuring capacity is available before scheduling. Enabling this option requires setting a **Max size**, which becomes mandatory. The new `schedulerReserved` field defaults to `false`, so existing volumes are unaffected. Configure this option when creating or editing an `EMPTY_DIR` volume in the console.
    - **LDAP Group Membership Audit Events**: LDAP sync now emits an audit event to `platform_event_logs` for every user↔group membership present in the directory. Administrators get a queryable record of group membership as of each sync; removals can be inferred by absence in the next sync. Requires the `identitySoftDelete` feature flag to be enabled.
    - **Data Access Audit for Spark Jobs**: Data access audit logging, previously available only for compute clusters, now covers Spark jobs as well. Ranger audit events from Spark job queries are recorded through the Event Stream audit pipeline, providing a unified audit trail across all Spark workloads.
  </NewFeatures>

  <Improvements>
    - **Spark Applications**
        - **Priority-Based Deployment Flow Next Run**: Spark jobs on the Priority-Based deployment flow now compute and display the next scheduled run time, matching support already available on the legacy scheduling flow.
        - **Stuck Spark Job Reconciliation**: Added periodic reconciliation for Spark jobs stuck in `Enqueued`, `Submitted`, or `Running` state after a missed Kubernetes event. Jobs are now synced against the actual Kubernetes `SparkApplication` state and marked terminal once Kubernetes no longer has the resource, instead of remaining stuck indefinitely.
        - **Job Orchestrator Log Verbosity**: Reduced default stdout log volume for job orchestrator server and worker pods. A new Helm value lets you opt back into verbose logging when needed. See [Helm Chart Settings](/user-guide/spark-jobs/job-orchestrator#helm-chart-settings).
    - **Compute Executor Defaults**: New compute clusters now default to 1 minimum executor and 2 maximum executors, providing a more practical baseline for autoscaling. Existing clusters are not affected.
    - **Spark Driver Memory Overhead**: Increased the default Spark driver memory overhead to 40% of the driver memory allocation, reducing the likelihood of driver pods being OOM-killed under heavy metadata or broadcast workloads.
    - **Unique Iceberg Table Locations**: The Iceberg REST catalog now assigns a unique storage path to each table by default, preventing the `remove_orphan_files` maintenance procedure from accidentally deleting data files belonging to a different table that shares the same location. Configurable via the `enforceUniqueIcebergTableLocations` setting on the REST catalog.
    - **Spark History Server Max Event Log Size**: Added `spark.history.fs.maxEventLogSizeBytes` to the Spark History Server Helm chart. Event logs exceeding this limit are skipped during rebuild, preventing OOM crashes caused by oversized logs from long-running applications. Default: 500 MB. Configurable via `services.sparkHistory.settings.maxEventLogSizeBytes`.
    - **Metastore Resource Configuration**: Metastore pod CPU and memory resources are now configurable via `services.metastore.resources` in Helm values. The defaults are `2Gi` memory request and `5Gi` memory limit. To override, set `services.metastore.resources.requests.memory`, `services.metastore.resources.limits.memory`, and optionally CPU values in your Helm values file. The previously hardcoded `kubernetes.io/arch: amd64` node selector has also been removed, since the metastore image is now published for both `linux/amd64` and `linux/arm64`.
    - **OpenAPI UI Improvements**: The aggregated OpenAPI UI served by the platform now loads updated assets reliably after an upgrade without requiring a hard browser refresh. The search box also filters by endpoint path, HTTP method, summary, and operation ID in addition to tag name, making it easier to locate specific endpoints.
    - **Leader Election Reliability for Schedulers**: Fixed an issue where an exception during leader election callbacks could permanently stop leadership re-election for SQL-related schedulers (query archival, query recovery). Scheduler tasks are now created once at startup and gated by a leader flag, so a leadership transition cannot crash the election loop.
    - **Access Token Expiry Improvements**
      - Access token expiry notifications now include the account name associated with the token, making it easier to identify which account needs attention.
      - Fixed an issue where a token with a deleted or orphaned owner made the daily expiry-notification job roll back and resend duplicate emails for every other token, every day.
    - **Event Stream Liveness Probe**: Updated the Event Stream container liveness probe from `/ready` to `/health`, improving pod restart accuracy when the service is alive but temporarily not ready to accept new events.
    - **Spark Operator**: Upgraded the Spark operator from 4.0.8 to 4.0.9, picking up upstream bug fixes and security patches.
    - **Access Policy Catalog Filter**: The catalog filter in the data security access policy UI now shows the correct set of catalogs available to administrators, matching the admin catalog list.
    - **Spark Connect Driver Configuration**: Updated the Spark Connect driver pod template to align with compute cluster defaults:
      - Switched the driver image from `spark` to `spark-py`, matching the image used by compute clusters.
      - Set `spark.driver.memoryOverheadFactor` to `0.4` (40% of driver memory), reducing the likelihood of driver pods being OOM-killed under heavy workloads.
      - Set `spark.hadoop.hive.server2.idle.session.timeout` to `1h` and `spark.hadoop.hive.server2.session.check.interval` to `1m`, so idle Thrift sessions are automatically expired instead of holding resources indefinitely.
    - **Platform Security Updates**
      - Patched the `spark-submit-service` image to version `1.0.5`, incorporating dependency updates.
      - Updated the `papyrus` Event Stream image to `2.0.2` and the `papyrus-loader` image to `2.0.3`, incorporating the updated liveness probe and stability fixes.
  </Improvements>

  <BugFixes>
    - **Job Schedule Next Run Time**: Fixed an issue where a scheduled Spark job's next run time showed the skipped run's start time instead of advancing, when the run was skipped because a previous run was still active under a `Forbid` [concurrency policy](/user-guide/spark-jobs/spark-application-config#concurrency-policy).
  </BugFixes>

      **Spark version:** [3.5.7-v6](./spark.md)
      **Iceberg version:** 1.9.0-iomete-4

</Release>

<Release version="3.18.0" date="August 5th, 2026">
  <NewFeatures>
    - **Read-Only Admin Role**: Added a new `READ_ONLY_ADMIN` role that grants read-only (GET) access to all admin APIs without any write access. This enables governance and self-serve tooling to read admin endpoints without granting the write permissions that existing admin roles carry.
    - **Create Resource Bundle Role**: Added a new Create resource bundle permission to domain scoped roles. This defines who can create a resource bundle within the domain.
  </NewFeatures>

  <Improvements>
    - **Gateway Rate Limiting**: Added an optional Nginx-level rate limit on the gateway. Each authenticated client gets its own budget, falling back to client IP for unauthenticated requests. Disabled by default and configurable via `services.gateway.rateLimit` Helm values. Note that the limit is enforced per gateway pod, not shared across replicas.
    - **Gateway Logging Controls**: Added Helm values for `iom-gateway` Nginx logging to make it easier to configure and reduce log volume. You can now:
      - Set `services.gateway.logging.errorLogLevel` to control gateway error log severity. Default changed from `debug` to `error`.
      - Set `services.gateway.logging.accessLog.enabled: false` to disable per-request access logs.
    - **Scoped Service Account Selection**: The "Run as user" dropdown now shows service accounts the current user can manage instead of every service account in the domain.
    - **Spark Application and Job Template Details**: Added **Last updated by** and **Last updated at** fields to Spark application and job template details, making it easier to see who most recently changed them and when.
    - **Docker Registry Editing**: Added the ability to edit existing Docker registries from the admin Docker settings page. Users can update the registry host, username, and password while name and Kubernetes namespace remain read-only.
    - **Comprehensive API Audit Logging**: All API requests are now logged to `platform_event_logs`, capturing user, timestamp, path, HTTP method, and success status. Health, metrics, and internal service-check endpoints are excluded.
    - **Vault Authentication Token Caching**: Increased the default cache TTL for Vault authentication tokens from 30 seconds to 60 seconds. IOMETE re-authenticates to the configured Vault server less often when resolving secrets, reducing auth token generation load, with no change to secret-resolution behavior.
    - **Reduced Job Orchestrator DB Load**: Reduced job orchestrator database storage and write load by disabling unused internal background services.
    - **Compute Driver Socket Exhaustion Detection**: Compute cluster drivers now report unhealthy when their ephemeral TCP port usage approaches exhaustion, so the Spark liveness probe (`features.iometeSparkLivenessProbe`, enabled by default) restarts a stuck driver instead of leaving it to fail every query while still reporting healthy.
    - **Configurable Catalog Sync Interval**: The compute cluster catalog sync interval, previously a fixed 10-second tick, is now configurable with `spark.iomete.catalogUpdates.interval`.
    - **Platform Security Updates**
      - **Metastore Image**: Patched critical and high-severity CVEs in the Hive Metastore image through targeted dependency swaps and removal of unused metastore dependencies. The image is now published for both `linux/amd64` and `linux/arm64`, in line with the rest of the platform. Hive and Hadoop versions are unchanged, metastore behavior is unchanged, and no metastore database migration is required.
      - **Job Orchestrator Image**: Patched remaining critical and high-severity CVEs in the job orchestrator images, including closing an unauthenticated WebSocket event-ingestion endpoint. The base image was also migrated to remove the affected OS packages entirely, with no change to job orchestrator behavior.
      - **Increased Retry Limit**: Updated SparkApplication CRD `RestartPolicy.onFailureRetries` to `1000` to ensure automatic recovery from OOM kills without manual pod restarts.  
      - **Executor Failure Window**: Configured `spark.executor.failuresValidityInterval=12h` to allow long-running analytical queries (several hours) enough time to fail and retry while clearing failure counts over a daily cycle.
  </Improvements>

  <BugFixes>
    - **Resource Bundle Management for Domain Owners**: Fixed an issue where a domain owner could not edit a resource bundle when the bundle was owned by another user or by a group excluding them.
    - **LDAP Custom Filter: Empty Result Handling**: Fixed an issue where LDAP filter validation blocked saving when any user or group filter returned no members. Empty groups can now be saved and will be populated on subsequent LDAP syncs once members are added.
    - **Stale Query Cleanup**: Added periodic cleanup for SQL Editor queries stuck in RUNNING or SUBMITTED state after pod restarts or lost Spark connections.
    - **Query Cancel Detection**: Fixed an issue where cancelling a query in the SQL Editor was not reliably detected by the executing thread.
    - **Spark Executor Count Tracking**: On long-running apps that cycled through more than 10,000 executors, the UI running-executor count could stall or drop to zero as executors were replaced. Executor state is now tracked with LRU eviction so live executors stay visible past the limit.
    - **Splunk Log Fetching**: Fixed an issue introduced in `v3.17.0` where the Logs tab for a terminated Spark driver returned only a few lines instead of the full log, with the count varying between refreshes. Log pagination on Splunk-backed deployments now returns complete logs. Only deployments using Splunk as the log store were affected.
    - **Spark Applications**:
      - **Runs Listing**: Fixed a data security issue where users with no access to any Spark job could see all runs in the run listing and timeline views instead of none. Opening a specific job or run still correctly enforced authorization, only the listing views were affected.
      - **Duplicate Job**: Fixed a `Not found` error when duplicating a Spark job from the Spark Applications page. Duplicating now opens the job template create page correctly, matching the existing behavior when duplicating from the Job Templates tab.
    - **Query Monitoring**: Fixed a `timezone mismatch` in the query list. `Start` time and `End` time columns now display in your local timezone, matching the query detail page (previously shown in UTC).
    - **Object Tree Name Casing**: Fixed an issue introduced in `v3.17.2` where table and view names were displayed in lowercase in the SQL editor object tree, so a table created as `MyMixedCaseTable` appeared in all lowercase. Names were always stored with their original case, only the displayed value was folded. Name matching remains case-insensitive, so existing queries keep working, and namespaces continue to display in lowercase. Disable `features.preserveIcebergIdentifierCase` in your Helm values to keep the previous all-lowercase display for downstream tools that depend on it.
    - **External Catalog Connection Leak**: Fixed a leak where compute clusters using an external Iceberg REST catalog never released that catalog's connections when a session ended, eventually exhausting the driver's local ports and failing queries with `BindException: Cannot assign requested address`.
    - **Secrets in Spark UI Details**: Fixed an issue where secret values supplied through Spark configuration could appear in plain text in the Details sections of the Spark UI, for example a password rendered in a query plan. Compute clusters, user-spawned Spark jobs, and Spark Connect now set `spark.redaction.string.regex`, which redacts secret values inside plan and configuration text in addition to the existing key-based redaction.
    - **Access Policy PATCH API**: Removed the consolidated `PATCH /api/v1/admin/data-security/access/policy/{policyId}` endpoint because it got introduced in the `v3.17.1` patch release even though it was a new feature. Clients must use the separate `/resources` and `/policy-items` PATCH endpoints instead.
  </BugFixes>

      **Spark version:** [3.5.7-v4](./spark.md), [3.5.5-v16](./spark.md)
      **Iceberg version:** 1.9.0-iomete-4 (Spark 3.5.7-v4), 1.9.3-iomete (Spark 3.5.5-v16)

</Release>

<Release version="3.17.3" date="July 21st, 2026">

  <Improvements>
    - **Platform Security Updates**
        - Remediated most outstanding critical and high-severity CVEs across the platform through targeted dependency updates, while avoiding base-image changes or major library version bumps to preserve platform stability.
        - Standardized patched versions of shared networking, JSON, and database-driver libraries across affected services.
        - Strengthened security across core platform services (identity, catalog, SQL, gateway, and compute proxy), along with the Spark execution stack and job orchestration components.
  </Improvements>

  <BugFixes>
    - **Spark Job Notifications**: Fixed a bug introduced in `v3.17.0` that silently blocked completion, failure, and abort notifications for scheduled Spark jobs. Manual runs were unaffected.  
    - Fixed a migration issue in the new **Classifications** feature that prevented column tags from appearing in the UI.  
    - **Table Sorting**: Fixed table sorting in Database Explorer, which broke in `v3.17.0`. Catalogs and databases sorted correctly, but tables did not. Tables now sort alphabetically by name.

    <Img src="/img/database-explorer/table-sorting.png" alt="Tables Sorted" centered style={{ marginTop: "16px" }} />

  </BugFixes>
</Release>

<Release version="3.17.2" date="June 22nd, 2026">
  <Improvements>
    **Performance**
    - **Reduced core service load**: Significantly lowered traffic to core service by batching configuration retrievals across Spark job API requests and event processing, while eliminating redundant cross-service calls. This removes thousands of unnecessary lookups per minute and reduces overall system overhead.
    - **Faster resource tag assignment**: Improved scalability by replacing individual database writes with bulk operations when assigning resource tags, reducing database round-trips and improving throughput.
    - **Eliminated duplicate resource tag writes**: Fixed an issue where resource tags were being written multiple times for the same Spark application, causing unnecessary database bloat and degraded query performance over time.
    - **Optimized Spark application queries**: Replaced an inefficient database loading strategy for resource tags that caused full-table scans on every query. Tags are now fetched in targeted batches, significantly reducing service memory consumption and query times.
  </Improvements>

  <BugFixes>
    - **Data Catalog Search Indexing**: Removed the embedding field from Typesense documents in the 3.17.x line to prevent bulk upsert timeouts while search embeddings are generated.
    - **TypeSense PVC StorageClass**: Typesense PVC storage class can now be controlled via helm values. This was removed in 3.17.0 version.
  </BugFixes>
</Release>

<Release version="3.17.1" date="May 28th, 2026">
  <Improvements>
    - **Access Policy PATCH API**: Added a consolidated `PATCH /api/v1/admin/data-security/access/policy/{policyId}` endpoint for updating resources and policy items in a single request. Based on customer validation where PATCH additions created duplicate rows and removals required exact full-entry matches, PATCH now updates existing matching entries in place: resource patches merge or remove columns within matching database/table blocks, and policy item patches merge or remove accesses for matching users/groups. The existing `/resources` and `/policy-items` PATCH APIs remain supported and now also use this updated merge/remove behavior.
    - **Email Editing**: User email addresses can now be updated from the UI for users created from the dashboard.
    - **Compute Creation Flow**: The Next button no longer blocks navigation on validation errors. Step through the form freely; validation runs only when you click Create/Save.
    - **Compute Configuration Tab**: Redesigned to match the Details view — Spark configs, env vars, arguments, jars, files, PyFiles, and packages now show as tagged rows with clear empty states.
    - **Job Template Docker Registry Filtering**: Docker registry options in job templates are now filtered by namespace, helping users select registries that are valid for the target namespace.
    - **Job Run Concurrency**: Spark jobs on the Priority-Based deployment flow now honor job-level concurrency limits. `Replace` aborts the in-flight run before starting a new one; `Forbid` rejects the new run while another is active. Applies to scheduled, manual, and retry runs. See [Concurrency Policy](/user-guide/spark-jobs/spark-application-config#concurrency-policy).
    - **Spark Config & Environment Variable Display**: Long Spark config and environment variable values in compute clusters now stack vertically, making them easier to read at a glance.
  </Improvements>

  <BugFixes>
    - **Secrets Management V2**: Fixed secret creation errors for domain-scoped secret stores when domain IDs contain characters that are invalid in Kubernetes Secret names.
    - **Groups UI**: The Admin Console now shows the correct Last updated at time for groups, including soft-deleted LDAP entries.
    - **Secrets in Details & Review**: Fixed environment variables and Spark configs that reference secrets not being shown on Details and Review pages across resources.
    - **Jupyter Container Logs**: Added support for Loki as the logs provider for Jupyter Containers, enabling log retrieval on Loki-backed installs.
    - **Create Secret Popover**: Fixed the footer outset on the create secret popover so it aligns correctly within the panel.
    - **Query Monitoring**: Added the missing close button to the SQL plan details panel in Query Monitoring.
  </BugFixes>
</Release>

<Release version="3.17.0" date="April 21st, 2026">
  <Improvements>
    - **Access Policy Patch Support**: Added PATCH support for data access policies so admins can append or remove individual resources and policy items without resending the full policy definition.
      - **`PATCH /access/policy/{policyId}/resources`**: Adds or removes a resource entry from an existing policy.
      - **`PATCH /access/policy/{policyId}/policy-items`**: Adds or removes allow/deny policy items, including users, groups, roles, and their associated access permissions.
    - **LDAP Identity Management Improvements**:
      - Added automatic service account detection for LDAP-synced identities based on directory attributes such as `employeeType=Service`, ensuring these identities are imported as `Service Account` instead of `Person`. See [LDAP Configuration](/user-guide/ldap-configuration).
      - Improved LDAP filter validation for custom sync filters by always validating overall filter syntax, tightening validation for edited filter lines, handling spacing/indentation edge cases more reliably, and surfacing clearer save-time error messages for invalid filters. See [LDAP Configuration](/user-guide/ldap-configuration).
    - **Identity soft-delete** (behind the `identitySoftDelete` feature flag): When enabled, deleted users and groups are archived instead of permanently removed. This applies across all identity surfaces:
      - **LDAP sync**: LDAP-origin users and groups are reconciled incrementally: new identities are created, returning identities are restored, existing identities are updated in place, and identities no longer present in LDAP are archived instead of being hard-deleted. The same flag also enables soft-delete semantics for users, groups, and related identity mappings.
      - **SCIM**: Deprovisioning via SCIM (`DELETE` or `active=false`) archives the identity instead of permanently deleting it.
      - **User/group lifecycle**: Recreating a previously archived user or group unarchives the existing record instead of failing with a duplicate error.
    - **Access token identity validation**: Access token authentication now validates the associated user on every request and rejects tokens whose user has been archived or no longer exists.
    - **Resource Authorization System**: Added search and sorting by resource name alongside resource type filtering in the Resources tab of a resource bundle, making it easier to locate specific assets in large bundles.
    - **Spark Job Metrics**: Added spill metrics to the main job metrics page so disk spill can be monitored directly from the primary Spark application view.
    - **Permission-aware bundle selection**: Bundle lists shown during resource creation are now filtered to only include bundles where the user has at least one permission on the resource type being created.
    - **Bulk role assignment**: Added support for assigning a role to multiple users/groups simultaneously from the Roles page within a domain, reducing one-by-one administration work.

    **Compute**
    - **Min Executor Count**: You can now configure the minimum executor count when creating or editing a compute cluster, giving you finer control over baseline capacity and scale-down behavior. See [Creating a Cluster](/user-guide/compute-clusters/creating-clusters#general-tab).

      <Img src="/img/compute/compute-min-exec.png" alt="Min executor count setting in compute" centered />

    **Spark Applications**
    - **Namespace & Resource Bundle Filters**: Job templates, streaming jobs, and Spark applications pages now include filters by namespace and resource bundle, making it faster to locate resources in multi-namespace or multi-bundle deployments.
      - **Job Orchestrator**
        - **Queue Timeout & Config Failure Notifications**: Jobs that fail due to queue timeouts or job-level configuration errors now trigger notifications, so you are alerted immediately when a job cannot start. See [Queue Head Blocking Prevention](/user-guide/spark-jobs/job-orchestrator#queue-head-blocking-prevention-3150).
        - **Log Storage**: Job orchestrator logs can now be persisted to S3-compatible object storage, enabling centralized log retention and access across runs. See [S3 Log Storage](/user-guide/spark-jobs/job-orchestrator#s3-log-storage-3170).
        - **SSL Database Connection**: The job orchestrator can now connect to its backing database over SSL. See [SSL Database Connection](/user-guide/spark-jobs/job-orchestrator#ssl-database-connection-3170).

    **Data Catalog**
    - **Restored v2 Tag APIs**: Tag APIs removed in `v3.16.0` are restored as a compatibility layer on top of the new classification system. Existing clients continue to work without changes.
      - `createTag`, `addTableTag`, `removeTableTag`, `addColumnTag`, `removeColumnTag`
      - These endpoints are deprecated and will be removed in a future release. Migration to the [Classifications API](/user-guide/data-security/classifications) is strongly encouraged.
    - **Search Index Management moved to Admin Portal**: Clearing the data catalog search index via API is no longer supported, please use the Admin Portal instead. The endpoint remains available but performs no action.
    - **Metadata API Pagination**: Data catalog metadata retrieval now supports `page` and `size` query parameters (default size: 1000) to avoid memory pressure when retrieving large numbers of tables.

    **Secrets Management**

      Centralized secrets management with Domain and Global scoping, supporting Kubernetes and HashiCorp Vault backends simultaneously.

      **What's new:**
      - **HashiCorp Vault integration** — Use Vault (KV v2) alongside Kubernetes secrets with App Role or Token authentication
      - **RAS-enabled Vault configuration** — Fine-grained access control for Vault integrations via Resource Authorization System
      - **Secret selector UI** — Pick or create secrets directly from configuration fields
      - **Workload integration** — Secrets available in Spark jobs, Compute, Jupyter notebooks, and Storage configurations
      - **Secret selector permission model** — Listing secrets in the selector requires both **Use** permission on the Vault configuration and **List Secrets** domain permission. **List Secrets** governs Kubernetes secrets, which are aggregated alongside Vault secrets in the selector.

      :::info Feature Flag
      Enable in Helm values: `features.secretsV2.enabled: true`
      :::

      📄 Learn more: [Secrets Management Documentation](/user-guide/secrets)

    **Notebook**
    - **Jupyter Container Create Permission**: Added a dedicated `Create Jupyter Container` permission in managed roles. Users without this permission cannot create new Jupyter Containers.

      <Img src="/img/jupyter/create-notebook-permission.png" alt="Jupyter container create permission" centered />

    **Spark Submit Service Improved Memory Management**
      - Implemented TTL for Job logs in InMemorLogStorage for job submission logs
      - Implemented max cap for log lines captured in InMemoryLogStorage
      - Enhanced cleanup for URLClassLoaders created by spark submit operations.

    **IOMETE Spark**

    This release introduces IOMETE Spark **3.5.7-v1**, our first build on Apache Spark 3.5.7. **3.5.5-v12** is also available, shipping the same fork-level fixes as 3.5.7-v1 for users who want to stay on the 3.5.5 base.

    - Backported an upstream Apache Iceberg fix ([apache/iceberg#15511](https://github.com/apache/iceberg/pull/15511)) to the IOMETE Iceberg 1.9 fork, preventing table corruption when a commit fails partway through and the client retries.
    - Fixed `SHOW DATABASES/TABLES FROM <catalog>` checking permissions against the current catalog instead of the target catalog.
    - Fixed `INSERT OVERWRITE` on partitioned Iceberg tables with `partitionOverwriteMode=dynamic` bypassing authorization entirely.
    - Fixed global temp views inside CTEs crashing the planner; the auth extension was wrapping temp views as permanent and not cleaning up markers inside CTEs.
    - Added a new **ArrowFlight SQL** tab to the Spark UI for monitoring ArrowFlight sessions and operations.
    - Allowed binding `NULL` values to ArrowFlight prepared statement parameters (e.g. `WHERE (? IS NULL OR col = ?)`).
    - Removed Spark internal health-check queries from cluttering the Spark UI SQL tab.
    - When using the new Event Stream sink for Ranger audit events, dispatch is now asynchronous so audit delivery no longer blocks query threads.

    **Event Stream** (v2.0.0)
    - **Flexible ingest API**: The `/ingest` endpoint now accepts both a single JSON object and an array of objects.
    - **Backpressure**: Automatically stops accepting events when the system is overloaded, preventing unbounded file accumulation.
    - **Incremental compaction**: Triggers compaction after every N files (configurable), keeping partition file counts manageable.
    - **Pod-scoped storage isolation**: Each pod writes to its own subdirectory, enabling safe shared storage across multiple pods.
    - **Configurable storage**: Helm chart supports configurable `storageClassName` with optional local-storage provisioning for on-premise deployments.
    - **Empty folder cleanup**: Background service removes empty table directories after a configurable TTL.

  </Improvements>

  <BugFixes>
    - **Access token notifications**: Fixed issues where expiry notifications were not evaluated consistently until service restart, showed incorrect expiry dates, or omitted the related account name from the notification.
    - **Splunk log retrieval**: Fixed truncated Splunk log viewing by adding paginated retrieval, allowing users to access more than the previous 5000-row limit in the UI.
    - **Activity Monitoring Domain Owner Access**: Fixed an issue where domain owners could not view query details or Spark plan graphs of other users' queries. Domain owners can now view details and Spark plan graphs for all queries within their domain.
    - **Activity Monitoring Query Archival**: Fixed an issue where queries marked as unreachable were not getting archived to Iceberg
    - **Secrets v1 reference masking**: Fixed an issue where secrets-v1 references such as `${secrets.DB_PASSWORD}` in environment variables and Spark config were being replaced with `******` in API responses. The masking logic now correctly skips values that are already secret references, preserving them as-is.
    - **AWS S3 compatibility**: Fixed several issues that prevented IOMETE services from running reliably against AWS S3.
      - Fixed Iceberg REST catalog failures on AWS S3 caused by missing endpoint handling and incorrect region resolution.
      - Fixed Spark History Server failing to load event logs stored on AWS S3.
    - **Event Stream stale catalog connections**: Fixed "Connection pool shut down" errors caused by stale Iceberg catalog connections. Catalog connections are now refreshed automatically.
    - **Event Stream file processing timeouts**: Fixed file processing timeouts caused by unbounded parallel processing. File and folder processing parallelism is now limited.
    - **Event Stream compaction timeouts**: Fixed compaction timeouts caused by accumulation of thousands of small parquet files per write cycle. Incremental compaction now keeps file counts under control.
  </BugFixes>

      **Spark version:** 3.5.7-v1
      **Iceberg version:** 1.9.3

</Release>

<Release version="3.16.2" date="February 25th, 2026">
  <BugFixes>
    - Fixed an issue where event consumption from Kubernetes resources (including Spark applications) was not working appropriately due to a bug in initialization, causing jobs to remain stuck in "enqueued" state despite Spark applications running successfully.
    - Fixed Database Explorer unable to load databases in SQL Editor because of Jackson `InvalidDefinitionException` when deserializing `GeneralCatalog` instances.
    - Fixed an issue in DB Explorer where opening namespaces for JDBC-backed catalogs could fail.
    - Fixed Jupyter Container feature flag check.
    - Fixed case-insensitive namespace handling in the Iceberg REST catalog to prevent duplicate databases from being created under different casings.
    - Fixed credential vending to allow external compute access to tables when users have column-level permissions insteadof full table access.
    - Fixed an issue where system spark extension were being overridden by the extensions provided in spark config for both compute and spark jobs. Post fix, the spark config extensions get appended to the system spark extensions. 
    - Fixed an issue where LIMIT was being enforced to INSERT queries that contained CTE (WITH clause) executed via the SQL editor.
  </BugFixes>

  <Improvements>
    - Created dedicated worker for query scheduling
    - Added global system configs for Iceberg client-side table metadata caching (`cache-enabled`, `cache.expiration-interval-ms`, `cache.case-sensitive`). See [Iceberg REST Catalog - Client-Side Cache](/user-guide/spark-catalogs/internal#client-side-cache).
  </Improvements>

      **Spark version:** 3.5.5-v11
      **Iceberg version:** 1.9.3

</Release>

<Release version="3.15.3" date="February 25th, 2026">
  <BugFixes>
    - Fixed Jupyter Container feature flag check
    - Fixed case-insensitive namespace handling in the Iceberg REST catalog to prevent duplicate databases from being created under different casings.
    - Fixed an issue where system spark extension were being overridden by the extensions provided in spark config for both compute and spark jobs. Post fix, the spark config extensions get appended to the system spark extensions. 
    - Fixed an issue where LIMIT was being enforced to INSERT queries that contained CTE (WITH clause) executed via the SQL editor.
  </BugFixes>

      **Spark version:** 3.5.5-v11
      **Iceberg version:** 1.9.3

</Release>

<Release version="3.16.1" date="February 20th, 2026">
  <BugFixes>
    - Downgraded all AWS S3 SDK library versions due compatibility with Dell ECS
    - Introduced feature flag for new Scheduling functionality
  </BugFixes>

</Release>

<Release version="3.16.0" date="February 9th, 2026">
    <NewFeatures>
    ---
      - **Introducing Data Classifications (with Approval Workflow)**
        
        We’ve upgraded Data Governance with Data Classifications — replacing free-form tags with centrally managed, approval-based classification labels.

        **What’s new**

        - **Classifications replace tags**
          Classifications are now predefined by Admin / Security teams and include descriptions plus usage visibility.

        - **Request & approval workflow**
          Adding or removing a classification on tables or columns now requires approval. This prevents accidental data exposure and unexpected pipeline breaks.

        - **User-driven, admin-controlled**
          Users can request classification changes directly from the Data Catalog. Admins review, approve, or reject these requests with comments.

        - **Full visibility & audit trail**
          All requests are tracked in Classification Requests, with status, history, and reviewer feedback.

        - **Automatic policy enforcement**
          Once approved, existing security and masking policies tied to classifications apply immediately — no manual policy updates required.

        **Why this matters**

          Classifications often drive access control and masking. This change ensures sensitive operations are reviewed, governed, and auditable by design.

        📄 Learn more
        1. Main documentation: [Data Classifications Documentation](/user-guide/data-security/classifications)
        2. Best practices & example workflows: [Data Classification Best Practices](/user-guide/data-security/classification-best-practices)
        3. Migration Guides: [Guide](/user-guide/data-security/classifications#migration-guide-data-catalog-tags--classification-tags-315x--316x)


      - **Query Scheduling `BETA`**

        You can now schedule SQL queries directly from the SQL Editor. This feature enables automated query execution on custom intervals with full monitoring and management capabilities.

        :::warning Beta Feature
        This is a beta feature and may be unstable.
        :::

        **Key capabilities:**
        - **Schedule from SQL Editor** — Create schedules directly from any worksheet using the Schedule icon
        - **Flexible intervals** — Define schedules using simple intervals or advanced Cron syntax
        - **Run as user** — Execute queries as yourself or a designated Service Account
        - **Parameter support** — Configure query parameters at schedule time
        - **Centralized management** — View and manage all schedules from the new Schedules menu in the Workspace section
        - **Run history & monitoring** — Track execution history with detailed run information, task breakdowns, and execution graphs


      - **Event Streams `BETA`**

        Introducing a real-time event ingestion service that receives events via HTTP requests and continuously writes them to Apache Iceberg tables in near real-time. No need to manage complex infrastructure like Kafka.

        :::caution
        Event Streams requires `statefulsets` and `statefulsets/scale` permissions (apiGroup: `apps`) in the `iomete-lakehouse-role`. Update your Role before using this feature.
        :::

        <Img src="/img/user-guide/event-stream/connect.png" alt="Event Stream Connect" maxWidth="800px" centered />

        :::warning Beta Feature
        This is a beta feature and may be unstable.
        :::

        **Key capabilities:**
        - **Simple HTTP API** — Send events via POST requests with JSON data; no client libraries required
        - **Batch support** — Optimized for high throughput with batch event sending
        - **Near real-time** — Events appear in Iceberg tables immediately after ingestion
        - **Multi-language support** — Ready-to-use code snippets in cURL, Python, Java, JavaScript, Go, and more
        - **Scalable deployment** — Configurable replicas, CPU/memory allocation, and persistent volumes
        - **Full observability** — Real-time logs and Kubernetes events monitoring

        Once created, connect to your Event Stream using the provided endpoint and code snippets:

        📄 Learn more: [Event Stream Documentation](/user-guide/event-stream)

        **Internal Usage:**
        Event Streams are also used internally by IOMETE for platform audit logs and Ranger data access audit logs. The required system tables must be created before deployment if they don't already exist.

        📄 System Tables: [System Tables Documentation](/user-guide/system-tables)


      - **Secrets Management**

        Centralized secrets management with Domain and Global scoping, supporting Kubernetes and HashiCorp Vault backends simultaneously.

        **What's new:**
        - **HashiCorp Vault integration** — Use Vault (KV v2) alongside Kubernetes secrets with App Role or Token authentication
        - **RAS-enabled Vault configuration** — Fine-grained access control for Vault integrations via Resource Authorization System
        - **Secret selector UI** — Pick or create secrets directly from configuration fields
        - **Workload integration** — Secrets available in Spark jobs, Compute, Jupyter notebooks, and Storage configurations

        :::info Feature Flag
        Enable in Helm values: `features.secretsV2.enabled: true`
        :::

        📄 Learn more: [Secrets Management Documentation](/user-guide/secrets)

      - **Domain Authorization using RAS**

        Domain authorization will now use **RAS** instead of legacy domain role mappings.

        **What’s new**
        - Access is granted with granular permissions directly to users and groups.
        - Domain ownership supports both users and groups.
        - Zero-trust default: no implicit access; permissions must be explicitly granted.

        **Upgrade path**
        - New environments: enable `domainLevelBundleAuthorization` feature flag.
        - Existing environments: run the [ras-onboarding v1.0.5 migration job](https://github.com/iomete/iomete-marketplace-jobs/blob/main/ras-onboarding/README.md), then enable `domainLevelBundleAuthorization` feature flag.
        - Verify feature/module status from `GET /api/v1/modules`.

        📄 Learn more: [Domain Authorization Documentation](/user-guide/iam/ras/domain-authorization)

      - **Access Delegation for Iceberg REST Catalog**

        The Iceberg REST Catalog now supports [access delegation](https://iceberg.apache.org/spec/#access-delegation), eliminating the need to configure external compute engines (Spark, Trino, Starburst, etc.) with long-lived, bucket-wide credentials. Instead, the catalog handles data access on behalf of clients — they only need a catalog-level access token.

        IOMETE implements both modes defined by the Iceberg REST specification:

        - **Credential Vending** — The catalog issues temporary, scoped credentials per table. Permissions are derived from data security policies (`SELECT` → read-only, `INSERT`/`DELETE` → read-write). Credentials are short-lived and automatically scoped to the table's path.
        - **Remote Signing** — The catalog signs requests on behalf of clients using presigned requests. Credentials never leave the server.

        Both modes are disabled by default. They can be enabled globally via System Configs (`iceberg-catalog.vended-credentials.enabled` / `iceberg-catalog.remote-signing.enabled`) or per catalog via additional catalog properties.

        📄 Learn more: [Iceberg REST Catalog — Access Delegation](/user-guide/spark-catalogs/internal#access-delegation)
        📝 Deep dive with our blog post: [Access Delegation in Apache Iceberg](/blog/iceberg-access-delegation)

      - **Enterprise Catalog**

        A new **preview** IOMETE-managed catalog that simplifies multi-format table management. Enterprise Catalog is a format-agnostic catalog supporting **Iceberg, Parquet, JSON, CSV, ORC, Avro**, and **Text** — with Delta Lake and Hudi planned.

        **Key features:**
        - **Single catalog for multiple formats** — no need for separate catalogs per format
        - **Auto-configured** — connection properties, storage, and internal routing require no manual setup (name + warehouse only)
        - **IOMETE workload access** — available to Lakehouses, Spark jobs, and Jupyter notebooks

        :::warning Preview Feature
        This is a preview feature and is not production-ready. Breaking changes may occur before general availability.
        :::

        📄 Learn more: [Enterprise Catalog Documentation](/user-guide/spark-catalogs/enterprise)

      - **Access Token Suspension**

        Access tokens can now be **suspended** to immediately block all requests using that PAT token, without deleting it. A suspended token can be reactivated at any time to restore access — no service restart or redeployment required.

        📄 Learn more: [Access Tokens — Suspending and Reactivating](/user-guide/access-tokens/personal#managing-a-token)

      - **New Feature: Multi-Cluster Deployment**

        IOMETE v3.16.x introduces support for multi-cluster deployment, enabling organizations to distribute their data lakehouse workloads across multiple data centers and geographic regions for improved resilience, scalability, and enabling the unified control across multiple Kubernetes clusters.

        :::warning Important: Migration Planning Required
        Multi-cluster/region deployment is a significant architectural change. We strongly recommend working with your FDEs/Support team before enabling this feature. Each migration plan must be individually designed based on your existing infrastructure, data volumes, and business requirements.
        :::

        📄 Learn more: [Multi-Cluster Setup](/deployment/multi-cluster-setup)

    </NewFeatures>
    <Improvements>
    ---

      ## Per-Token Rate Limiting for REST Catalog

      Access tokens for the Iceberg REST Catalog can now be configured with a **max requests per second (maxRPS)** to prevent individual clients from overwhelming the service. When enabled, IOMETE deploys a dedicated rate limiter pod alongside the REST catalog.

      :::info Enable via Helm
      ```yaml
      features:
        ratelimiter:
          enabled: true
      ```
      :::

      📄 Learn more: [Access Tokens](/user-guide/access-tokens/personal) · [Iceberg REST Catalog — Rate Limiting](/user-guide/spark-catalogs/internal#rate-limiting)

      ## Concurrency Limiting for REST Catalog

      The REST catalog now supports a configurable maximum number of concurrent requests to prevent pod overload. When the limit is exceeded, the catalog returns **HTTP 503 Service Unavailable**.

      ```yaml
      # Helm values
      services:
        restCatalog:
          settings:
            maxConcurrentRequests: 10000  # default
      ```

      📄 Learn more: [Iceberg REST Catalog — Operational Settings](/user-guide/spark-catalogs/internal#operational-settings)

      ## Client Request Tracking for REST Catalog

      When enabled, HTTP metrics for the REST catalog are tagged with the access token name and user ID, giving per-client visibility into request rates, latency, and error rates in Grafana.

      ```yaml
      # Helm values
      services:
        restCatalog:
          settings:
            serviceAccountRequestTracking: true
      ```

      📄 Learn more: [Iceberg REST Catalog — Client Request Tracking](/user-guide/spark-catalogs/internal#client-request-tracking)

      ## **New Grafana Dashboards**

      We have added new Grafana dashboards for monitoring the health and performance of IOMETE services, including:


        - **External Traffic Dashboard**: If service account request tracking is enabled for REST Catalog, this dashboard shows the traffic coming to REST Catalog from different service accounts (see above for how to enable this feature).
        - **Compute Proxy Dashboard**: This dashboard is for admins of IOMETE to keep track of various metrics in compute proxy server.
        - **Event Stream Proxy Dashboard**

      Monitoring Chart is kept outside of IOMETE:
        - **name**: `iomete-monitoring-chart`
        - **version**: `2.2.4`

      ## Hive Metastore Upgrade (Hive 4.0.0)

      We have completed a major upgrade of the Hive Metastore to **Hive 4.0.0**. This release addresses multiple security vulnerabilities while maintaining full compatibility with **Spark 3.5.5**.

      ### What’s included
      - Upgrade of the Hive Metastore to Hive **4.0.0**
      - Security and dependency updates
      - No changes to existing Spark images or production workloads
      - New metastore image version: **metastore:7.1.1**

      ### Compatibility
      - Fully compatible with **Spark 3.5.5**
      - Existing Spark jobs continue to run without interruption
      - No restart or update of compute workloads is required

      ### Impact
      - This is a **backward-compatible** upgrade
      - No user action is needed
      - No expected changes to query behavior or performance

      ## Spark Submit Service Improved Memory Management

        - Implemented TTL for Job logs in InMemorLogStorage for job submission logs
        - Implemented max cap for log lines captured in InMemoryLogStorage
        - Enhanced cleanup for URLClassLoaders created by spark submit operations.

      ## Access Policy Patch Support

      New PATCH endpoints for access policies let admins append or remove individual resources and policy items without resending the full policy. Two endpoints are available:

      - **`PATCH /access/policy/{policyId}/resources`** — Add or remove a resource entry from a policy
      - **`PATCH /access/policy/{policyId}/policy-items`** — Add or remove allow/deny policy items (users, groups, roles, and their access permissions)

      ## Spark & ArrowFlight

      **Spark version:** 3.5.5-v10
      **Iceberg version:** 1.9.3

      - Added support for **Bind Variables** in JDBC ArrowFlight connections to Spark Compute
      - Spark UI now correctly displays SQL queries executed via ArrowFlight JDBC
      - Enhanced error handling for ArrowFlight JDBC exceptions

    </Improvements>

    <BugFixes>
      - Fixed an issue where Database Explorer did not fully enforce data permission policies
    </BugFixes>

</Release>

<Release version="3.15.2" date="February 19th, 2026">
  <BugFixes>
    - Move/Delete worksheets in My Workspace issue is resolved.
    - Fix issue with Streaming Job  download all logs
    - Fixed an issue where jobs were incorrectly killed during idle periods when executors scaled to zero.
  </BugFixes>

</Release>

<Release version="3.15.1" date="January 5th, 2026">
    <BugFixes>
        - Downgraded all AWS S3 SDK library versions to fix compatibility issues with S3-compatible storage providers.
    </BugFixes>
</Release>

<Release version="3.15.0" date="January 5th, 2026">
  <NewFeatures>
    - **Event Ingest Service**:
      - Introducing a high-performance event ingestion service built in Rust, designed for efficient event streaming and storage to Iceberg tables.
      - The service exposes `/ingest` API for event ingestion.
      - **Configuration**:
        - To enable the Event Ingest service, set the following feature flag:
          ```yaml
          eventIngest:
            enabled: true
          ```
        - To enable Ranger audit logs to send events to the Event Ingest service and persist them in Iceberg tables:
          ```yaml
          dataAccessAudit:
            enabled: true
          ```

    - **Platform Event/Audit Logging**:
      - Important: Above mentioned **Event Ingest Service** should be enabled.
      - Introduced event/audit logging for platform activities, including:
        - User actions across identity management
        - User actions across resource bundles
        - User actions across data security
      - Events include: user, group, and role management operations, resource bundle changes, data security policy updates (access policies, masking policies, row filter policies)
      - Events stored in managed iceberg catalog: `spark_catalog.iomete_system_db.platform_event_logs` with format:
        - user_id, occured_at, service, action, success and payload

    - **Namespace Resource Bundles**
        - A namespace resource bundle will be created automatically for each namespace when namespace is created.
        - Domain owner can give namespace access to the users in the namespace bundle.
        - The user can view quota and utilization and deploy resources only within namespaces they are authorized to access.
        - **Configuration**:
          - To enable namespace resource bundles:
            ```yaml
            onboardNamespaceMappingRas:
              enabled: true
            ```
          - To migrate existing namespaces to use namespace resource bundles, follow the [instructions](https://github.com/iomete/iomete-marketplace-jobs/blob/main/ras-onboarding/README.md).

    - 📊 **BI Dashboards** `BETA`
      - We're excited to introduce **BI Dashboards** — a powerful new feature that allows you to create interactive dashboards directly from your SQL query results within the IOMETE platform.
        <Img src="/img/getting-started/release-notes/3.15.0/dashboards.png" alt="IOMETE Dashboards" />

      - **Create and manage Dashboards**
        - You can now organize your data visualizations into dashboards for better insights and reporting. Create new dashboards directly from the workspace sidebar by right-clicking on any folder and selecting **New dashboard**.
        <Img src="/img/getting-started/release-notes/3.15.0/create-dashboard.png" alt="Create dashboard" maxWidth="200px" />


      - **Add Charts to Dashboards**
        - Transform your SQL query results into visual charts and add them to dashboards with just a few clicks:

          - Run your SQL query and switch to the **Chart** view
          - Configure your chart by selecting **X** and **Y** axis fields
          - Click **Add** to dashboard to save the visualization

            <Img src="/img/getting-started/release-notes/3.15.0/add-to-dashboard.png" alt="Create dashboard"  />


      - **Widget Configuration**
        - When adding a chart to a dashboard, you can customize:
          - Widget name — Give your visualization a descriptive title
          - Description — Add optional context about what the data represents
          - Target dashboard — Browse and select from existing dashboards
           <GridBox>
              <Img src="/img/getting-started/release-notes/3.15.0/dashboard-name-and-browse.png" alt="Create dashboard"  />
              <Img src="/img/getting-started/release-notes/3.15.0/select-dashboard-to-add.png" alt="Create dashboard"  />
            </GridBox>

      - **Your Widget, Live on the Dashboard** 🎉

        <Img src="/img/getting-started/release-notes/3.15.0/dashboards.png" alt="IOMETE | Dashboards"  maxWidth="800px" />

        - Once you've selected a dashboard and clicked Add, your chart instantly appears on the dashboard — ready to deliver insights. View all your widgets together in a unified layout, with each visualization displaying real-time data from your SQL queries. Mix and match different chart types like **bar** charts, **pie** charts, **treemaps**, and other charts to build comprehensive reporting views.

    - **Widget Actions**
      - Each widget on a dashboard includes a context menu with the following options:

        - View as table — Switch between chart and tabular data views
        - Configure chart — Modify chart settings and appearance
        - Edit SQL — Jump back to the underlying query
        - Rename — Update the widget title
        - Remove — Delete the widget from the dashboard

          <Img src="/img/getting-started/release-notes/3.15.0/widget-actions.png" alt="Dashboard widget actions" maxWidth="600px"  />

        - **Auto-Sync Indicators**
          - Widgets display a "Last sync" timestamp showing when the data was last refreshed, helping you track data freshness across your dashboard.

  </NewFeatures>
  <Improvements>
    - **Spark Job Orchestration (Priority-Based Deployment Flow)**:  
      - **Prevent Queue Head Blocking**:
        - Jobs blocked at queue head due to quota limits are now automatically retried or cancelled after configurable thresholds.
        - Configurable via the following system properties:
          - `job-orchestrator.queue.head-timeout-seconds` *(default: 3600)* – wait time before timeout
          - `job-orchestrator.queue.head-retry-count` *(default: 0)* – retry attempts before cancellation
      - **Batch Job Deployments**:
          - Jobs are now validated and deployed in batches, improving deployment speed during job bursts.
          - Batch size is configurable via Helm chart: `jobOrchestrator.settings.batchSize`.
      - **Job Queue Visibility**:
          - Job details now show the specific resource blocking deployment (CPU, memory, pods, or storage) when a job is waiting in the queue.
          - Added visibility for queue timeout retries, cancellation reasons, and reschedule events.
        <Img src="/img/guides/spark-job/job-queue-reason.png" alt="Job queue visibility" />
      - **Scheduling Reliability**:
        - Jobs incorrectly scheduled due to stale quota data are now automatically retried.
        - Reduces failures from timing mismatches between quota checks and resource allocation.
      - **Cleanup & Maintenance**:
        - Added periodic cleanup for completed queue runs and logs to prevent unbounded data growth.
        - Configurable via Helm chart: `jobOrchestrator.settings.jobRunCleanup`.
      - **Splunk Integration**:
        - Added support for basic auth for log fetching when Executor log fetching is enabled
      - **Other Improvements**:
        - Consistent propagation of `Run as user` and custom tags for scheduled Spark jobs.
        - Manual and retry runs now reuse existing deployments instead of creating duplicates.

      :::important Configuration Update Required
      Jobs using `Priority-Based` deployment flow without a configured cron schedule require a one-time configuration update to initialize the deployment.
      :::
    - **Access token manage permission**: Access token management functionality is now role-based.
    <Img src="/img/user-guide/iam/roles/access-token-permission.png" alt="Access Token Manage" maxWidth="800px" centered />

    - **Database Explorer Improvements**:
        - We have added a feature flag `arrowFlightForDbExplorer` to run Database Explorer on the **Arrow Flight** protocol. This improvement significantly enhances performance for large metadata sets.
        ```yaml
        arrowFlightForDbExplorer:
          enabled: true
        ```
      - **Data Security Policy Enforcement**: This update also enables **Data Security policy enforcement** within the Database Explorer. Metadata listings are now filtered based on active policies, ensuring users only see resources they are authorized to access. The above flag needs to be enabled to have this functionality.

    - **Data Explorer - Snapshot Storage Visibility**
      - Enhanced **Storage Footprint** with unified metric cards for size and file count.
      - Added **Live vs Historical** snapshot ratio visualization.

      <Img src="/img/getting-started/release-notes/3.15.0/data-explorer-snapshoot-footpring.png" alt="Data Explorer |Snapshoot footpring" />

    - **Data Explorer - Snapshot Storage Visibility - Backend**
      Added new metrics to track Iceberg table and database sizes including all snapshots:
        - Number of files for an Iceberg table including all snapshots (so showing true number of files for a table if they look into their storage)
        - Total size of an Iceberg table including all snapshots
        - Total DB/schema size including all snapshots

          <Img src="/img/getting-started/release-notes/3.15.0/new-metrics.png" alt="New Metrics" />
      :::important Catalog Sync Update Required
         The Catalog Sync job needs to run with a newer version (4.3.5) for the new fields to be visible.
         Refer : [Marketplace Release Notes](/docs/deployment/on-prem/release-notes/marketplace-jobs.md) for more information.
      :::

    - **Spark History Update Interval**:
      - Changed Spark History Server update interval from 30 seconds to a very large value to prevent frequent filesystem scans while serving the Spark UI.
        ```yaml
          # Spark History Server - Services that stores Spark Job's History and Metrics
          sparkHistory:
            ...
            settings:
              updateInterval: "2147000000s"
            ...
        ```
      - Updated Spark History Server configuration to replace the default history provider with the custom IOMETE filesystem-based history provider (*org.apache.spark.deploy.history.IometeFsHistoryProvider*) for reading and serving Spark application event logs.

    - **New Priority Class**
      - Added new priority class `iomete-operational-support` to support extra pods running in data-planes for operational support tasks within IOMETE platform.
        - spark-proxy-server-**namespace**
        - prefect-worker-**namespace**

        ```yaml
        ...
        priorityClassMappings:
          iomete-compute: "iomete-compute"
          iomete-spark-job: "iomete-spark-job"
          iomete-notebook: "iomete-notebook"
          iomete-operational-support: "iomete-operational-support"
        ...
        ```
    - **Compute Secret Masking**
      - Compute secrets were previously not masked, while Spark job secrets were. Added the same masking capability to compute resources to enhance security.
        <Img src="/img/getting-started/release-notes/3.15.0/secret.png" alt="Secret Masking" />

  </Improvements>
  <BugFixes>
    - **Spark Applications**:
      - Fixed startup timeout logic to properly abort Spark applications when driver is running but executors stuck in `PENDING` state due to resource quota violations or fragmentation.
    - **Maintenance**:
      - Fixed ordering of Spark Extensions to enable zorder sorting in rewrite data files operation
    - **Token**:
      - Fixed expiration date of access tokens with `never` expiration
    - **SQL Editor**:
      - Fixed failing database browser loading empty database
    - **Spark / Iceberg**
      - Fixed a regression introduced in Iceberg v1.8.0 that prevented creating views on file-based sources (CSV, Parquet, ORC). The previous behavior has been restored.  
        **Spark version:** 3.5.5-v9  
        **Iceberg version:** 1.9.3
  </BugFixes>
</Release>

<Release version="3.14.3" date="December 2, 2025">
    <BugFixes>
        - Fixed compatibility issue stemming from latest version bump of AWS S3 jars. 
          AWS is now always doing checksums against request/response. This fails on Dell ECS as there is some compatibility issue.
    </BugFixes>
</Release>

<Release version="3.14.2" date="December 1, 2025">
    <Improvements>
        - We have patched various outstanding security vulnerabilities in iom services.
        - We switched over to Alpine Linux for our iom services as our base image to reduce memory footprint.
        - Various libraries have been upgraded to a recent or the latest version.
        - Added basic authentication that allows us to authenticate with splunk for log fetching. Now, pulling logs from splunk for executors and drivers in IOMETE UI is possible. 
    </Improvements>
</Release>

<Release version="3.14.1" date="November 5, 2025">
    <Improvements>
        - Users can now add resources to resource bundles where they are the owner or listed as an actor.
    </Improvements>
</Release>

<Release version="3.14.0" date="October 27, 2025">
  <NewFeatures>
    - **Docker Tag Alias Management**:
      - Introduced UI-based management for Docker tag aliases in the Console, allowing domain users to create, edit, and delete aliases without modifying Helm configurations.
      - Domain-level tag aliases are now stored in the database and can be updated dynamically without pod restarts, while global tag aliases continue to be managed via Helm chart configuration.
      - Unique alias validation within each domain prevents conflicts and maintains consistency across Spark resources.
    - **Ranger Audit events**:
      - Added internal HTTP sender for Ranger Audit events
  </NewFeatures>

  <Improvements>
    - **Spark Job Filtering Enhancements**:
      - Added "Run as user" column to Job Template and Streaming Job listing pages.
          <Img src="/img/getting-started/release-notes/3.14.0/spark-job-template-run-as-user.png" alt="Job Templates | run as user" />
      - Implemented filtering by "Job User" (Run as user) for both Job Template Applications and Spark applications.
          <Img src="/img/getting-started/release-notes/3.14.0/spark-applications-run-as-user.png" alt="Spark applications | run as user" />
      - Improved time-based filtering to include running jobs that started before the selected time window, ensuring active jobs remain visible regardless of when they were initiated.

    - **SQL Workspace Improvements**:
      - Added `Copy to` functionality to copy worksheets and folders from one location to another
      - Added `Copy name` and `Copy full path` options for worksheets and folders

        <div class="row">
          <div class="margin-right--md">
            <Img src="/img/getting-started/release-notes/3.14.0/sql-workspace-copy-to.png" alt="SQL editor | workspace copy to" maxWidth="360px" />
          </div>
          <Img src="/img/getting-started/release-notes/3.14.0/sql-workspace-copy-name.png" alt="SQL editor | workspace copy name" maxWidth="360px" />
        </div>

      - Currently supports opening the menu with both right-click and the three-dots button in Workspaces and Database Explorers.
        <div class="row">
          <div class="margin-right--md">
            <Img src="/img/getting-started/release-notes/3.14.0/sql-db-right-click-menu.png" alt="SQL editor | database explorer menu" maxWidth="360px" />
          </div>
          <Img src="/img/getting-started/release-notes/3.14.0/sql-worksheet-right-click-menu.png" alt="SQL editor | workspace menu" maxWidth="360px" />
        </div>


    - **Spark driver and executor logs view**:
      - Improved log download functionality by separating it into `Visible logs` and `All logs`.

        **Visible logs** downloads the logs currently shown based on applied filters. **All logs** downloads the complete log set without filters. (This may take a few minutes if the log size is large.)
        <Img src="/img/getting-started/release-notes/3.14.0/spark-logs-download-button.png" alt="Spark logs download" />

    - **Docker tag alias improvement**:
      - Suggesting `tag aliases` on docker images in private registries.
        <Img src="/img/getting-started/release-notes/3.14.0/docker-tag-alias.png" alt="Docker tag alias" maxWidth="700px" />

    - **Data-Catalog Stale Data Cleanup**:
      - Added automatic stale data cleanup logic in the Data-Catalog (Data-Explorer) service.
      - By default, all data not synced within 14 days will be automatically deleted.
      - The retention period can be configured using the environment variable STALE_DATA_RETENTION_DAYS (applies to iom-catalog-service).
      - Note: Data-Catalog Search will not be automatically cleaned — to refresh the indexed data, manually delete it using "Clean search" button and perform a full re-sync.

    - **Storage Configuration Enhancements**:
      - Added storage provider options to Storage Config form for improved selection and display.
      - Simplified StorageConfigForm and TestConnection components for better maintainability.
      - Added back button to ErrorResult component in StorageConfigCreate for improved navigation.

    - **Resource Management**:
      - Combined namespace quota components into a unified tabbed interface for better organization.

        <GridBox>
          <Img src="/img/getting-started/release-notes/3.14.0/namespace-quotas.png" alt="Namespace Quotas" />
          <Img src="/img/getting-started/release-notes/3.14.0/resource-compute-quotas.png" alt="Resource Compute Quotas" />
        </GridBox>

      - Added `Storage class name` to Volume details view for improved visibility.
         <Img src="/img/getting-started/release-notes/3.14.0/volume-details.png" alt="Volume Details" maxWidth="600px"/>
      - Improved handling of non-array data in namespace quotas by resource type.

    - **Jupyter Container Improvements**:
      - Improved Jupyter Containers deployment to respect priority class threshold

  </Improvements>

  <BugFixes>
    - Fixed an issue where test connection in create/edit catalog and create/edit storage config was not working properly.
  </BugFixes>
</Release>

<Release version="3.13.2" date="November 5, 2025">
    <Improvements>
        - Users can now add resources to resource bundles where they are the owner or listed as an actor.
    </Improvements>
</Release>

<Release version="3.13.1" date="October 28, 2025">
  <Improvements>
  - Added support for optional bundle in Spark Job creation via API call. Spark Job is added to default resource bundle if no bundle id is provided in request payload
  </Improvements>
  <BugFixes>
  - Fixed Spark Job logs permission issue
  </BugFixes>
</Release>

<Release version="3.13.0" date="October 13, 2025">
  <Improvements>
    - **Jupyter Containers**:
        - Implemented automatic sign-in when launching a new Jupyter Container instance, removing the need for manual authentication.
        - Added persistent storage support for Jupyter Container instances using **PVC** and **NFS**. Volume attachment is now **optional** — users can choose to launch temporary Jupyter Containers without any volume attached.
        - Onboarded Jupyter Containers to the [RAS framework](/user-guide/ras/resource-bundles), enabling management through resource bundles.  You can now streamline access control by granting permissions to users and groups at the resource bundle level.
    - **Spark Applications filtering optimizations in UI**:
      - Optimized SQL queries for filtering Spark applications by resource tags.
    - **Resource Bundles**:
      - Added search and sort functionality to the resource bundle listing dashboard to improve resource bundle user experience.
    - **Spark Job Metrics Link**:
      - Updated Grafana links on the Job Run page to include a **5-minute time buffer** around job duration to account for ingestion delays.
      - Added **`var-app_id`** and **`var-job_id`** query parameters for precise filtering directly from the console.
    - **External Grafana Dashboard**:
      - Added support for configuring external Grafana dashboard URLs via system configuration with given properties 
        - `external-grafana.service-availability.dashboard-url`
        - `external-grafana.alerting-rules.dashboard-url`
      - This allows monitoring links to work seamlessly even when Grafana is hosted externally.
    - **Resource Quotas Visualization enhancements**:
      - Added resource quota visualization to both the **Admin Portal → Namespaces** page and the **Domain Home Page**, showing usage for Compute Clusters, Spark Jobs, and (if enabled) Jupyter Containers at the namespace level.
      - These visualizations appear only when Priority Classes are enabled in helm chart.
      - Moved the **tooltip** to the right side and aligned **values** inside the tooltip to the right for better readability.
      <Img src="/img/user-guide/home-page/resource-quota.png" alt="Home Page" maxWidth="800px" centered />
    - **Resource Quota Enforcement**:
      - **All Resources**:
        - Introduced **volume-based threshold checks** in addition to existing quota checks for **Compute Clusters**, **Spark Jobs**, and **Jupyter Containers**.
        - Added **frontend validations** so users can instantly see if their resource requests exceed quotas before submitting.
          <Img src="/img/user-guide/spark-jobs/quota-validation-frontend.png" alt="Resource Quota Validation" maxWidth="800px" centered />
        - Added a **Resource Allocation Summary** on create/edit pages to show how much of each resource will be used versus maximum limits.
          <Img src="/img/user-guide/spark-jobs/quota-summary.png" alt="Resource Quota Summary" maxWidth="800px" centered />
        - Quotas continue to be enforced at both the **namespace** and **priority-class** levels (when configured).
      - **Spark Job**:
        - For jobs using the new **Job Orchestrator** flow, additional quota checks have been added to further improve **job queuing** when limits are reached. This ensures consistent quota enforcement across both **job creation/update** and **job scheduling**.
          - CPU (requests)
          - Memory (requests)
          - Storage (general & storage-class-specific)
          - PersistentVolumeClaims (PVCs) (general & storage-class-specific)
        - **Grafana Dashboard Update**: Job Orchestrator dashboards now display updated quota utilization insights.
    - **Resource Create/Edit Page**: Displayed the **storage class name** for **On-Demand PVC** volumes, making it easier for users to identify which storage class will be used for each volume.
      <Img src="/img/user-guide/spark-jobs/on-demand-pvc.png" alt="On Demand PVC" maxWidth="800px" centered />
    - **Spark Images for Spark Jobs**:
      - Added support for selecting configurable IOMETE Spark images when creating Spark Jobs, with available versions defined via the `docker.defaultSparkVersion` and `docker.additionalSparkVersions` fields in the Helm chart’s `values.yaml` file.  
      - Image options are shown dynamically based on the chosen application type — **Python** displays Python based images, while **JVM** displays JVM based images.
      <Img src="/img/user-guide/spark-jobs/spark-image.png" alt="Spark Image List" maxWidth="800px" centered /> 
    - **Deployment Flow Renamed**: Renamed the deployment flow from **Prefect** to **Priority-Based**.
    - **Spark Job Access Management**: Onboarded Spark Jobs to the [RAS framework](/user-guide/ras/resource-bundles), enabling management through resource bundles. You can now streamline access control by granting permissions to users and groups at the resource bundle level eliminating the need to manage role based permissions
    - **SQL Editor CSV Export permission**: CSV export functionality in the SQL Editor is now role-based. A new permission has been added to roles to control access to exporting result sets as CSV files.
    <Img src="/img/user-guide/iam/roles/sql-export.png" alt="SQL Editor CSV Export" maxWidth="800px" centered />
    - **Admins are now fully authorized users in RAS**: **Super Admin**, **Domain Manager Admins** and **Domain Owners** have full authorization within the [RAS framework](/user-guide/ras/resource-bundles).
    - **Spark/Arrowflight**: 
      - Added possibility to override the content-type for the Arrow file format when uploading data to S3 (Offload mode enabled). For overriding you can set spark configuration per compute or on a global level `spark.iomete.arrow.flight.sql.arrowFetch.storage.s3.contentTypeOverride`.
      - Onboarded Spark to new RAS Authorization. Now external clients using JDBC/ODBC or Spark Connect will have to have a `consume` rights on RAS in order to utilize Spark.
  
  </Improvements>

  <BugFixes>
    - **Spark Jobs**: 
      - **Job Validation Fix**:
        - Fixed an issue where jobs could be created or updated with type **SCHEDULED** without providing a schedule, causing broken entries in the Jobs UI.  
        - **Cause**: Missing validation allowed `SCHEDULED` jobs to be created without a schedule.  
        - **Fix**: Added validation requiring a schedule when creating or updating `SCHEDULED` jobs.
            - **Note/Important: If missing, the API now throws an error.**
        - **Migration**: Existing invalid jobs are automatically corrected by changing their type to **MANUAL**.
      - **Restart Policy Fix**:
        - Fixed an issue where Spark jobs configured with the **Restart Policy = Always** failed to restart and got stuck in the **Failing** state.
      - **Streaming Job Status Fix**: Fixed an issue where streaming job status remained outdated during startup or execution timeouts because only the Spark application status was being updated.
      - Removed validation which required connection tests to pass while creating storage configs
    - **SQL Editor**:
      - Fixed an issue where selected database was not being propagated when connecting via Arrow Flight.
      - Fixed an issue where appending a query tag to the end of the SQL statement caused a syntax error.
    - **Access Token Expiry Notifications**:
      - Fixed an issue where system-managed tokens were being incorrectly included in expiry notifications.
    - **Spark History**:
      - Fixed the issue where clicking "Spark UI" to access Spark History sometimes resulted in "Application not found" error. To enable this optimization, set the following values:
        - spark.history.provider=org.apache.spark.deploy.history.IometeFsHistoryProvider
        - spark.history.fs.update.interval=2147000000 (large number, nearly Int.MAX_VALUE)
  </BugFixes>
</Release>

<Release version="3.12.2" date="September 25, 2025">
  <BugFixes>
      - Improved NFS validation, to ensure multiple NFS storages can exists and be used for different workloads
      - Removed validation which required connection tests to pass while creating storage configs
      - **Resource Bundle list**
        - Fixed issue where the **Archive** button did not work in the dropdown menu.

    - **Resource Bundle Form**

      - Made the **Description** field optional.
      - Set the default **Owner** type to **Group**.

    - **Resource Bundle Detail – Permissions Form**

      - Set the default **Actor** type to **Group**.
      - Removed the **Permission Preview** page.

    - **Spark (ArrowFlight)**

      - Resolved an issue where queries with LIMIT over the ArrowFlight protocol still triggered a full table scan.
      - Removed an unnecessary bucket-level permission check in ArrowFetch that was causing incorrect “access denied” errors.

    - **SQL Editor** - Fixed manual scrollbar dragging issue in Database Explorer.

  </BugFixes>
</Release>

<Release version="3.12.1" date="September 23, 2025">
  <BugFixes>
  - Fixed compute cluster single-node cluster creation failure due to resource quota validation issue.
  </BugFixes>
</Release>

<Release version="3.12.0" date="September 22, 2025">
:::caution **Caution**  
Upgrade with caution. Core Authorization System has changed to RAS, in case you enable it (via helm feature flag) you will have to perform the migration Spark Job from [IOMETE Marketplace](https://github.com/iomete/iomete-marketplace-jobs/tree/main/ras-onboarding)
:::
  <NewFeatures>
  - **Spark ArrowFlight S3 Offload (ArrowFetch mode)**
      - We’re introducing ArrowFetch, a powerful new way to export large datasets.
      This feature leverages direct export from Spark executors to S3, eliminating the driver bottleneck and enabling faster, more scalable, and memory-safe exports.
      With ArrowFetch, you can accelerate exports of big and huge datasets, making it especially valuable for external clients such as BI tools, QA tools, and enterprise data pipelines.
      To enable this feature, set the configuration: `spark.iomete.arrow.flight.sql.arrowFetch=true`
      and provide the required S3 settings as shown in the documentation.
  <Img src="/img/user-guide/spark-arrow/arrowfetch.png" alt="ArrowFetch configurations" maxWidth="650px" centered /> 
  - **Resource Authorization System (RAS) - Resource Bundles**
      - We're excited to introduce **Resource Bundles**, a powerful new feature that revolutionizes how you organize and manage access to your IOMETE resources. Resource Bundles allow you to group related resources — such as compute clusters, storage configurations, and workspaces — into logical collections with centralized permission management.
      - With Resource Bundles, you can now streamline access control by granting permissions to users and groups at the resource bundle level eliminating the need to manage role based permissions. The system supports flexible ownership models, allowing resource bundles to be owned by individual users or groups, with automatic inheritance through group hierarchies. You can easily transfer assets between resource bundles, set granular permissions for different resource types, and maintain organized, secure access to your platform resources.
      - See here for detailed information: [Resource Authorization System Documentation](/user-guide/ras/resource-bundles)

   <Img src="/img/user-guide/iam/ras/bundle-list.png" alt="Resource Bundle List" maxWidth="1000px" centered />

    - **Storage Configurations**:
      - Configure external storage backends with secure authentication.
      - Onboard resources to these storages and manage access through resource bundles.
      <Img src="/img/user-guide/storage-configs/storage-config-list.png" alt="Storage Configurations" />
      See the [Storage Configs documentation](/user-guide/storage-configs) for details.
    - **Workspaces**:
      - Organize SQL worksheets into custom workspaces with folder hierarchies.
      - Assign dedicated storages to workspaces via storage configs for data isolation & compliance.
      - Control access through resource bundles, restricting view/write permissions for specific users or groups.
      <Img src="/img/user-guide/workspaces/workspace-list.png" alt="Workspaces" />
      Learn more in the [Workspaces documentation](/user-guide/sql-editor/workspaces).

    - **EmptyDir Volume Support**

      We've added support for **EmptyDir** as a new volume type.
      With EmptyDir it will be possible to isolate different workloads, automatic post-cleanup, defining usage
      limits while using node local disk which is not possible with Host Path volume type.
      <Img src="/img/user-guide/volumes/emptydir-create.png" alt="On Demand PVC create" maxWidth="600px" />
      Check [documentation](/user-guide/volumes#emptydir)

    - **NFS Volume Support**:

      We’ve added support for **NFS (Network File System)** as a new volume type.
      With this update, users can now mount external NFS shares directly into their workloads.
      When creating a new volume, simply select **NFS**, provide the **server address** and **exported path**, and the system will handle the rest.
      <Img src="/img/getting-started/release-notes/3.12.0/volume-nfs.png" alt="NFS Volume" />

  </NewFeatures>

  <Improvements>
    - **Access Token Expiry Notifications**: Added support for configurable notifications when access tokens are nearing expiry. Two notification levels are available: *WARNING* and *CRITICAL*. Administrators can define how many days in advance of a token’s expiry the notification should be sent to its owner(s). These settings are configurable in the *System Config* screen using the properties: `access-tokens.notifications.warning` and `access-tokens.notifications.critical`.
    - **Domain Creation Enhancements**:
      - Users no longer need to provide a *Display Name* when creating a domain.  
        - The system now automatically uses the Domain ID as the display name.  
        - Users can still update the display name if they prefer a different name.
      <Img src="/img/user-guide/domain/domain-create.png" alt="Domain Create Page" maxWidth="45rem" centered />
      - Domain IDs now support hyphens (`-`), aligning with conventions already used elsewhere in the platform.
      - **Benefit**: Makes domain creation easier and more consistent, reducing friction during setup.
    - **Spark Applications**
      - We added the namespace column to the *Spark Applications* page inline with the *Job Templates* and *Streaming Jobs* pages 
    - **Resource Quota Enforcement**:
      - Added threshold checks for *Compute Clusters*, *Spark Jobs*, and *Jupyter Containers*.  
      - Users can no longer create or update these resources if doing so would exceed:
        - Namespace-level resource quotas  
        - Or quota limits defined for the **priority class** of the resource (if configured)
      - **Benefit**: Prevents creation of resources that cannot actually run due to quota breaches, ensuring more predictable behavior.
    - **Job Orchestrator (New Spark Deployment Flow)**:  
        - **Prevent Job Starvation**:  
          - Introduced Weighted Round Robin (WRR) scheduling between high- and normal-priority jobs, configurable via `job-orchestrator.queue.high.scheduling-share-percentage` system config.
          - With this configuration, instead of scheduling only high-priority jobs until the high-priority queue is empty, the system allocates 90% of slots to high-priority jobs and 10% to normal-priority jobs by default. This ensures normal-priority jobs still progress and prevents starvation, while high-priority jobs continue to receive preference.
          - Config updates are applied automatically every minute, and admins can adjust the config at any time to match their requirements.
        - **Queued Jobs Visibility**:  
          - Queued jobs are now visible in the IOMETE console on both the Spark Applications listing page and within individual job runs page.
          - Users can also abort queued jobs when needed, providing better control over job management.
    - **JVM Memory Management**: Optimized JVM memory management for the control plane service to maximise the utilisation of allocated memory.
    - **Spark Connect RestClient**: Added liveness and readiness probes to the Spark Connect RestClient to ensure it is healthy and responsive.
    - **Spark Operator Submit Service**: Implemented metrics endpoint for tracking job submission and JVM metrics.
    - **Spark Overhead Memory Customization**: Spark overhead memory is now customizable within the pod memory limits.
  </Improvements>

  <BugFixes>
    - **Global Spark Settings**: Fixed an issue where settings marked as *secret* were incorrectly saved as masked values (`*******`) instead of preserving the original value.
    - **IOM-Catalog Service**: Fixed an OOM issue in the catalog service that occurred during export of tags-related metadata. 
      - **Cause**: Entire tags metadata was being loaded into memory leading to crashes.  
      - **Solution**: Optimized export to filter metadata at the database level and process only what’s required, preventing excessive memory usage.
    - **Spark Operator Submit Service**: Fixed a memory leak issue in the spark operator submit service that occurred when submitting large numbers of Spark jobs.
      - **Cause**: The spark operator submit service was not properly cleaning up in memory error tracking logs after job submission.
      - **Solution**: Implemented proper cleanup of error tracking logs in memory after job submission.
    - **SQL Editor Worksheets**: Fix disappeared words in the worksheet that occurred when navigating to another worksheet and back.
      - **Cause**: The S3 upload was causing truncation when UTF-8 characters required multiple bytes (e.g., accented characters, emojis).
      - **Solution**: Fixed by calculating actual UTF-8 byte length instead of character count to ensure complete file uploads.
  </BugFixes>
</Release>

<Release version="3.11.2" date="September 22, 2025">
  <BugFixes>
  - Fixed users not being able to turn off sending events to Spark History in their Spark jobs. We corrected that we always overwrote setting `spark.eventLog.enabled` to `true`   
  </BugFixes>
</Release>

<Release version="3.11.1" date="August 24, 2025">
  <NewFeatures>
    - **Hybrid Log Retrieval with Kubernetes Hot Storage**:
      - We have added **hot storage** support, allowing recent logs to be served directly from Kubernetes whenever pod logs are available, and the system automatically falls back to external storage like Splunk, Loki, or Elasticsearch if pod logs are not found.
      - This configuration is only valid when using external log sources (Splunk, Loki, or Elasticsearch). Kubernetes cannot be used as a log source together with hot storage.
      - **Helm configuration example for Splunk** (`values.yaml`):
        ```yaml
        logging:
          source: "splunk"          # splunk | loki | elasticsearch
          splunkSettings:
            endpoint: "https://splunk.example.com"
            token: "bearer-token"   # bearer token created in Splunk Settings -> Tokens
            indexName: "main"
          hotStorage:
            enabled: true
            source: "kubernetes"    # currently only kubernetes is supported
        ```
      - **Notes**:
        - Ensure Kubernetes log retention is configured to cover the time ranges you care about; once pods are gone, logs will only be available in external storage.
        - If `hotStorage.enabled: false`, all requests use the external integration if configured.
  </NewFeatures>
  <BugFixes>
    - Fixed missing YAML document separator (`---`) that caused both `spark-log-masking-regexes` and `priority-class-mappings` ConfigMaps to be invalid and not created during Helm upgrades.
    - Fixed an issue where the `useSparkConnectForDbExplorer` feature flag was not respected in the frontend, causing DB Explorer to use v2 APIs (using compute cluster for metadata retrieval) instead of the intended Spark Connect service.
  </BugFixes>
</Release>

<Release version="3.11.0" date="August 11, 2025">
  <NewFeatures>
    - **IOMETE Spark**: Spark version spark-3.5.5 is a default version set.
    - **PriorityClass Mappings**: Implemented Priority Class Mappings, which enables to configure priority classes mappings in helm charts.
    - **Log Management**: 
      - Built Executor Logs feature enabling real-time viewing of compute and Spark job executor logs in the UI. 
      - Added support for downloading logs from external logging systems including Splunk, Loki, and EFK.
    - **Tag Filtering on Spark/Streaming Job List**: You can **search** and **filter** the Spark/Streaming job list by **resource tags**.
      <Img src="/img/getting-started/release-notes/3.11.0/job-filter-by-tag.png" alt="Job Filter By Tag" />
    - **New SQL Chart Types**: You can now visualize SQL query results with **Pie Charts**, **Scatter Plots**, **Treemaps**, and **Composed Charts**.

      <Img src="/img/getting-started/release-notes/3.11.0/sql-pie-chart.png" alt="SQL Pie Chart" />
      <Img src="/img/getting-started/release-notes/3.11.0/sql-scatter-chart.png" alt="SQL Scatter Chart" />
      <Img src="/img/getting-started/release-notes/3.11.0/sql-treemap-chart.png" alt="SQL Treemap Chart" />
      <Img src="/img/getting-started/release-notes/3.11.0/sql-composed-chart.png" alt="SQL Composed Chart" />
    - **Parent-Child Relationship for Groups**:
      - On the **Group Details** page, users can now see both their **directly assigned** and **parent** groups.
      - Added two tabs:
        - **Sub groups** (Inheriting to)
        - **Parent groups** (Inherited from)
      - Same updates applied to **Domain Group Members**.
      - ***Note**: Currently, group relationships apply only to LDAP members.*
      <Img src="/img/getting-started/release-notes/3.11.0/sub-groups.png" alt="Sub groups" maxWidth="700px" centered />
      <Img src="/img/getting-started/release-notes/3.11.0/parent-groups.png" alt="Parent groups" maxWidth="700px" centered />

  </NewFeatures>

  <Improvements>
    - **Job Orchestrator**:
      - Job Priority Restrictions:
          - Only Domain Admins can upgrade jobs to HIGH priority.
          - Regular users can manage NORMAL jobs, edit HIGH, and downgrade to NORMAL.
          - Existing jobs and normal operations remain unaffected.
      - Worker Deployment Changes: Workers moved to respective data planes, reduced resource usage, and added per-namespace configurations.
      - Spark Job Quota Enhancements: Added PriorityClass quota support; system now applies the most restrictive limit across namespace and job-specific quotas for CPU, Memory, and Pods.
    - **API Improvements**: Implemented exposing the token management operations in the API / swagger.
  </Improvements>
 
  <BugFixes>
    - Fixed an issue where resources quotas in the homepage picked up the priority class quota instead of the namespace quota.
    - Fixed an issue where the USE command on a catalog failed with access_denied when the user had access to only specific databases, by adding proper catalog-level USE privilege support.
  </BugFixes>
</Release>

<Release version="3.10.2" date="August 3, 2025">
  <BugFixes>
    - Fixed an issue where the `spark.dynamicAllocation.enabled` flag was always set to false.
    - Fixed an issue where the `spark.executor.instances` was set to 1 even when dynamic allocation was disabled.
    - Fixed an issue where the user failed to query the view when they lack the permission to the underlying table, even if the user has a permission to the view. 
    - Disabled `delete table` button in database explorer within SQL Editor sidebar.
  </BugFixes>
</Release>

<Release version="3.9.3" date="July 23, 2025">
  <BugFixes>
  - Patched `antiAffinity` rules, customers can now configure soft affinity rules for Spark driver pods to help distribute them across nodes and reduce the probability of most drivers ending up on the same node. This can be enabled by setting the flag `iometeSparkDriverAntiAffinity.enabled` to true in values.yaml during installation.
  - The iom-core pod now dynamically reloads any `docker.tagAliases` defined in `values.yaml`, removing the need to restart the pod.  
  </BugFixes>
</Release>

<Release version="3.10.1" date="July 22nd, 2025">
  <BugFixes>
    - Fixed an issue where column descriptions and tags were being unintentionally overridden by the catalog-sync job.  
      - Descriptions will now be preserved if already present.  
      - Tags from the sync job will be merged with existing tags instead of replacing them.
    - Added validations of tags and label names based on the rules mentioned [here](https://kubernetes.io/docs/concepts/overview/working-with-objects/labels/#syntax-and-character-set).
      - It has been implemented in API level, so that integrated tools to be validated as well.
      - It has been implemented in UI level as well, so the users to be informed about valid syntax formats.
  </BugFixes>
</Release>

<Release version="3.10.0" date="July 15, 2025">
  <NewFeatures>
    - **Job Orchestrator [Beta]**: This is the beta release of our broader initiative to bring orchestration to IOMETE. To enable it, set the flag `jobOrchestrator.enabled` in `values.yaml`.
      - **Priority-based Scheduling**: Users can now prioritize the scheduling of business-critical jobs over regular-priority jobs.
        <Img src="/img/guides/spark-job/job-update-page.png" alt="Job Update Page" maxWidth="600px" centered />
      - **Resource-aware Execution**: Jobs are only submitted when there is sufficient cluster capacity, helping prevent failed or stuck jobs. 
      - **Built-in observability**: We've added rich metrics to monitor queue state, job wait times, and scheduling patterns in real time.
        <Img src="/img/guides/spark-job/job-metrics-monitoring-graphs.png" alt="Job Monitoring Graph" />
      For an in-depth overview, check out the official [press release](/user-guide/spark-jobs/job-orchestrator).

    - **Jupyter Containers [Beta]**: Jupyter Containers is a powerful new feature that brings familiar Jupyter development environments directly into your IOMETE Platform. This enhancement enables data engineers and analysts to spin up dedicated, pre-configured Jupyter environments with just a few clicks.
      Key highlights:
      - Create isolated Jupyter containers with customizable resource allocation.
      - Each container comes with JupyterLab pre-installed and ready to use. Click "Open JupyterLab" to directly access Jupyter environment from IOMETE UI.
      - Pre-installed Spark libraries for immediate access to distributed computing.
      - Direct connectivity to IOMETE Compute clusters via Spark Connect.
      - Essential developer tools pre-installed: git, aws cli, sparksql-magic, pandas, other libraries and extensions.
      - Authentication: Use your IOMETE username as the default token. Optionally, setup a password to protect sensitive files within container.

      Platform admins can enable it during installation by setting `jupyterContainers.enabled` in `values.yaml`.
      For more details please refer to Jupyter Container's user guide: [Jupyter Containers](/user-guide/notebook/jupyter-containers).

    - **LDAP Group Inheritance**: Group hierarchies synced from LDAP are now taken into account when evaluating Data Security policies. Groups inherit data policies from parent groups in the same way users inherit them.
      - For example, in the diagram below, any data policies applied to the "Data Science Team" will also apply to the "ML Engineers" and "Data Analysts" groups — in addition to any policies directly assigned to those child groups.
        <Img src="/img/getting-started/release-notes/3.10.0/ldap-group-inheritance.png" alt="LDAP Group Inheritance" />
      - This behavior is enabled by default in IOMETE. It can be disabled by setting the feature flag `ldapGroupInheritance.enabled` to `false` in `values.yaml` during Helm installation.

    - **Activity Monitoring**: We are releasing the beta of our own Spark Query Plan viewer. You no longer need to access the UI to view query plans! Enable this feature via `activityMonitoringQueryPlans.enabled` in `values.yaml` during installation.
      <Img src="/img/getting-started/release-notes/3.10.0/query-monitoring-plan.png" maxWidth="700px" centered />
      - Improved visualization of shuffle metrics on the Query Monitoring Details page.
      - Domain owners can now view and cancel all queries within their domain, while regular users can only see and cancel their own queries.
        <Img src="/img/getting-started/release-notes/3.10.0/query-monitoring-domain-member-filter.png" alt="Query Monitoring filter by domain members" maxWidth="700px" />

  </NewFeatures>

  <Improvements>
    - **IOMETE Spark**: Customers can now configure soft affinity rules for Spark driver pods to help distribute them across nodes and reduce the probability of most drivers ending up on the same node. This can be enabled by setting the flag `iometeSparkDriverAntiAffinity.enabled` to `true` in `values.yaml` during installation.
    - Moved hardcoded `iom-openapi` pod resource settings into `values.yaml` in the Helm chart for easier customization.
    - The number of applications shown on the Spark History summary page is now configurable. Set this in `values.yaml` under `services.sparkHistory.settings.maxApplications`.  
      See the Spark property [`spark.history.ui.maxApplications`](https://spark.apache.org/docs/latest/monitoring.html) for more information.
    - Added a new option in the SQL Editor's Database Explorer to delete tables directly from the Iceberg REST Catalog. This is useful when a table is corrupted and Spark cannot delete it. The user must have `DROP TABLE` privileges to perform this operation.  
      <GridBox>
        <Img src="/img/getting-started/release-notes/3.10.0/delete-table-action.png" alt="Data explorer delete table" />
        <Img src="/img/getting-started/release-notes/3.10.0/delete-table-confirm.png" alt="Data explorer delete table" />
      </GridBox>
    - Added a context menu with `Close` and `Close All` options to SQL Editor worksheet tabs for quickly closing the current or all tabs.
      <Img src="/img/getting-started/release-notes/3.10.0/sql-tab-close-all.png" alt="SQL editor tab close all" maxWidth="700px" centered />
    - Tags attached to Spark jobs are now propagated to the corresponding Kubernetes pods as labels.This enables resource management or categorization based on job-specific tags.
      <Img src="/img/k8s/tag-pod-label-propagation.png" alt="Job Tag As a Pod Label" />
  </Improvements>
 
  <BugFixes>
    - Added support to configure the maximum allowed cookie size for HTTP requests. This is useful for customers encountering issues with large cookies. Set the value via `services.gateway.settings.maxCookieSize` in `values.yaml` (default: `128k`).
    - Fixed an issue with access token renewal when executing SQL queries.
    - Patched the data-plane init job to ensure the metastore starts correctly post-install when special characters are used in the PostgreSQL password.
    - Fixed a bug where updates to LDAP settings were not reflected in periodic LDAP syncs.
    - Minor fix to ensure the `iom-catalog` service consistently appears on the health check page.
    - Git Repositories in sql editor now has support for subgroups in gitlab.
    - Allow trailing semicolon in Iceberg CALL statements for better Spark SQL compatibility
  </BugFixes>
</Release>

<Release version="3.9.2" date="July 14th, 2025">
  <Improvements>
    - **Job resource accounting using tags**: Tags that are attached to the spark jobs will be propagated to the pod as labels, which could be used for resource management of jobs categorized by specific tags.
       <Img src="/img/k8s/tag-pod-label-propagation.png" alt="Job Tag As a Pod Label" />
  </Improvements>
  
  <BugFixes>
    - Move hard coded iom-openapi pod resources to values.yaml in chart.
    - Access token renewal issue while executing SQL queries is fixed.
    - Fixed bug where LDAP settings updates were not reflected in periodic LDAP sync.
  </BugFixes>
</Release>

<Release version="3.9.1" date="July 4th, 2025">
  <BugFixes>
    - Fixed an issue where queries run from the SQL Editor were missing automatic `LIMIT` clauses. This was resolved by updating `defaultSparkVersion` in the default HELM chart (`v17`), as older Spark image versions did not enforce limits correctly.
    - Removed unintended debug logging from the `iom-socket` pod to reduce log noise.
  </BugFixes>
</Release>

<Release version="3.9.0" date="June 25, 2025">
  <NewFeatures>
    - **Sensitive data improvements on UI**: Users can now mark variables in the global spark settings as 'sensitive', which shows them redacted on the UI going forward
      <Img src="/img/getting-started/release-notes/3.9.0/spark-settings-masking.png" alt="Sensitive Spark Settings" />
    - On installation, admins can specify `docker.sparkLogMaskingRegexes` in the `values.yaml` which will help mask sensitive data shown on the compute logs.
      This should be specified as named key-value pairs, in the example below we mask passwords, vault tokens and ports:
      ```yaml
      docker:
        sparkLogMaskingRegexes:
          password_mask: "(?i)(password\\s*=\\s*)[^&\\s]+"
          vault_token_mask: "(?i)(vault\\\\s*token\\\\s*[:=]\\\\s*)(s\\.[a-zA-Z0-9]{20,})"
          port_mask: "(?i)(on\s+port\s+)(\d{2,5})"
      ```
      <Img src="/img/getting-started/release-notes/3.9.0/compute-log-masking.png" alt="Compute log masking" />
  </NewFeatures>

  <Improvements>
    - **UI Improvements**: The SQL editor in the IOMETE console now supports multiple tabs. Each tab can be configured with a different compute/catalog/database combination.
      <Img src="/img/getting-started/release-notes/3.9.0/sql-editor-tabs.png" alt="SQL Editor tabs" />
  </Improvements>

  <BugFixes>
    - Fixed a bug in the IOMETE Console that prevented Jupyter kernel configurations from displaying.
    - Patched the logic behind the "Cancel" action in the SQL Editor to prevent it from hanging.
    - The `iom-core` pod now dynamically reloads any `docker.tagAliases` defined in `values.yaml`, removing the need to restart the pod.
    - Fixed issues that could prevent scheduled Spark applications from sending failure notifications.
  </BugFixes>
</Release>

<Release version="3.8.2" date="June 24, 2025">
  <BugFixes>
    - Minor bug fix on the IOMETE console that prevented Jupyter kernel configuration from showing
  </BugFixes>
</Release>

<Release version="3.7.3" date="June 24, 2025">
  <BugFixes>
    - Patched the logic behind the "Cancel" action in the SQL Editor to prevent it from hanging.
    - The `iom-core` pod now dynamically reloads any `docker.tagAliases` defined in `values.yaml`, removing the need to restart the pod.
    - Fixed issues that could prevent scheduled Spark applications from sending failure.
  </BugFixes>  
</Release>

<Release version="3.8.1" date="June 9, 2025">
  <NewFeatures>
    - **Notifications**: We added the ability for users to select the type of security to use when connecting to their SMTP
      <Img src="/img/getting-started/release-notes/3.8.1/smtp-configuration.png" alt="Configure SMTP" />
  </NewFeatures>

  <BugFixes>
    - Fixed a bug that users were not able to use the "restart" button for Compute clusters
    - We added pagination to tables in the data explorer and data catalog
  </BugFixes>
</Release>

<Release version="3.8.0" date="June 9, 2025">
  <NewFeatures>
    - **IOMETE Spark**: IOMETE Spark version `3.5.5-v1` is now available for testing! We recommend configuring it in the `docker.additionalSparkVersions` section of `values.yaml` during installation. This enables users to select this version as a custom image when setting up a lakehouse. You can also use it as the base image for your Spark jobs.
    - We released a patch for IOMETE Spark `3.5.3-v14` that fixes an issue preventing it from starting correctly when feature flags for Activity Monitoring were not enabled.
  </NewFeatures>

  <BugFixes>
    - Fixed a bug introduced in version `3.7.0` that prevented IOMETE from being installed from scratch if `docker.tagAliases` was not explicitly set in `values.yaml`.
    - When users are not allowed to view certain columns in a table, the error message now correctly lists the columns they *do* have access to, instead of the generic "access denied" message previously shown in the SQL Editor.
    - Improved the IOMETE REST Catalog to better handle high load and avoid out-of-memory errors.
    - Added pagination to the LDAP sync job to prevent oversized requests and ensure all users and groups can be synchronized to IOMETE in manageable chunks.
    - Made a small update to worksheet duplication to avoid naming conflicts when a duplicate already exists.
    - Proper support has been added for `-` and `.` characters in secret names.
    - Restored the `Runs as user` field in the Spark Applications section to indicate the privileges under which a job was executed.
  </BugFixes>
</Release>

<Release version="3.7.0" date="May 26, 2025">
  <NewFeatures>
    - **Activity Monitoring**: 
      - Users can now only view their own queries within a domain, enhancing data privacy and security.  
      - A new **Shuffle Metrics** section has been added to the Query Monitoring Details page, providing deeper insights into query performance.  
        <Img src="/img/getting-started/release-notes/3.7.0/shuffle_metrics.png" alt="Shuffle Metrics" />
      - We've also introduced **Total Memory Spilled** to the Performance Metrics section, helping users better diagnose memory-intensive queries.
    
    - **IOMETE Spark**: 
      - Administrators can now define **Docker image tag aliases** using the `docker.tagAliases` field in the `values.yaml` 
        file of the Helm chart used during installation. These aliases simplify image version management for Spark jobs configured 
        in the IOMETE console—allowing teams to reference a friendly name (like `stable` or `experimental`) instead of specific tags. 
        A dedicated UI for managing these aliases is planned for a future release.  
        <Img src="/img/getting-started/release-notes/3.7.0/spark_job_labels.png" alt="Spark Job Docker image tag aliases" />
      - Users can now select specific **IOMETE Spark Images** when running jobs on compute clusters. 
        The list of selectable images is configurable via the `docker.additionalSparkVersions` field in the same `values.yaml` file.  
        <Img src="/img/getting-started/release-notes/3.7.0/compute_cluster_custom_docker_image.png" alt="Compute cluster custom Docker image" />
      - During installation, administrators can configure **Docker image tag aliases** in the `docker.tagAliases` section of 
        the `values.yaml` file. These aliases can be referenced when setting up Spark jobs in the IOMETE console. For example, 
        aliases like `stable` and `experimental` can point to specific versions:
        ```yaml
        docker:
          tagAliases:
            stable: 4.2.0
            experimental: latest
        ```
        We intend to move the configuration of these aliases from the Helm chart to the IOMETE console in a future release.
      - In addition to tag aliases, administrators can control which **IOMETE Spark images** are available for compute clusters. 
        The `docker.defaultSparkVersion` field defines the default image used at startup, while `docker.additionalSparkVersions` 
        allows users to choose from a list of alternative versions. This enables testing of new Spark versions or fallback to 
        older ones if issues arise. For example:
        ```yaml
        docker:
          defaultSparkVersion: 3.5.3-v12
          additionalSparkVersions: [3.5.3-v11, 3.5.3-v13, 3.5.5-v1]
        ```
  </NewFeatures>

  <Improvements>
    - Spark jobs now explicitly set the `SPARK_USER` environment variable on their Kubernetes pods to ensure jobs run under 
      the intended user to avoid Spark falling back on the OS default under specific circumstances.
    - We've improved the **retry logic** for Spark Connect authentication to reduce failures caused by temporary issues.
    - **UI Improvements**: We moved job notifications to a separate tab in the **Job Details** page
      <Img src="/img/getting-started/release-notes/3.7.0/job_notifications_tab.png" alt="Job Notifications Tab" />
  </Improvements>

  <BugFixes>
    - In the **Query Monitoring** section, users within a domain can now only view their own queries for security reasons. 
      Administrators retain the ability to view all queries across users via the **Query Monitoring** page in the Admin Portal.
    - When **Registering an Iceberg Table** via the SQL Editor, we now select the metadata file with the **latest timestamp**, 
      rather than the one with the highest lexicographical name. This ensures that the most recent schema and snapshot information is used, 
      addressing issues where compactions could cause the lexicographical order to be out of sync with the actual modification time.
    - Fixed an issue where adding or removing notifications from a job would cause the schedules of scheduled jobs to be unintentionally reset.
  </BugFixes>

</Release>

<Release version="3.6.0" date="May 12, 2025">
  <NewFeatures>
    - **Activity Monitoring**: Spark job metrics can now be automatically archived to the IOMETE system table `activity_monitoring_spark_jobs` in Iceberg when feature flag `sparkJobArchival` is enabled.
    - **Spark Job Archival**: Added new feature flags to archive spark job statistics. If set, spark job statistics will be periodically archived to IOMETE system table `activity_monitoring_spark_jobs` in Iceberg
  </NewFeatures>

  <Improvements>
    - **UI Improvements**: 
      - Removed the option to set the number of executors when running in single-node mode, as it is not applicable in driver-only configurations
      - Fix bug that can prevent worksheet creation in SQL editor
    - IOMETE Spark now treats all catalogs used in queries as case-insensitive. This behavior can be disabled by setting the Spark configuration `spark.iomete.lowercaseCatalogNames.enabled` to false at the cluster or global level.
  </Improvements>

  <BugFixes>
    - Patch to automatically detect whether SSL/TLS should be used based on the SMTP port
    - Fixed issue where some pods did not initiate leader election after losing leadership, causing IOMETE internal maintenance jobs to stop running
    - Fixed issue where Spark status events were intermittently not sent to the frontend due to leader election instability
    - Fixed issue where the iom-identity pod intermittently returned incorrect permissions for tag-mask policies
    - Fixed permission enforcement issue in Spark Connect where queries using `spark.sql(...).explain(...)` did not correctly validate the permissions of the user issuing the request. This did not affect queries of the form `spark.sql("EXPLAIN ...")`
    - Restored logging functionality for pod iom-socket
  </BugFixes>
</Release>

<Release version="3.4.2" date="May 11, 2025">
  <BugFixes>
    - Fixed iom-identity pod intermittently returning incorrect permissions on tag-mask policies
    - Restored logging functionality for pod iom-socket
  </BugFixes>
</Release>

<Release version="3.5.1" date="Apr 30, 2025">
  <BugFixes>
    - Scheduled Data Compaction jobs now support namespaces other than the default
  </BugFixes>
</Release>

<Release version="3.5.0" date="Apr 29, 2025">
  <NewFeatures>
    - **Activity Monitoring**: Administrators can now cancel running queries directly from the IOMETE console
      <Img src="/img/getting-started/release-notes/3.5.0/activity_monitoring_cancel_query.png" alt="Cancelling Queries" />
    - **Notifications**: 
      - Administrators can now add an SMTP server integration on the IOMETE console to allow IOMETE to send e-mail notifications
        <Img src="/img/getting-started/release-notes/3.5.0/smtp_integration.png" alt="SMTP Integration" />
      - Users can add e-mail addresses to the configuration of a Spark job and select on which job events they wish to trigger an e-mail
        <Img src="/img/getting-started/release-notes/3.5.0/job_notifications.png" alt="Job Notifications`" />
    - **Custom masking expressions**: Next to our predefined masking rules, users can now configure custom masking expressions. In addition, we also support configuring under which conditions this custom masking expression should be applied.
      <Img src="/img/getting-started/release-notes/3.5.0/custom_masking_expression.png" alt="Custom Masking" />
    - **Kubernetes workload isolations**: 
      - Kubernetes administrators can configure dataplantolerations during IOMETE installation, allowing Spark workloads to be assigned to specific nodes.
      - Priority Classes can also be configured during installation.
  </NewFeatures>

  <Improvements>
    - **API Improvements**: 
      - Data security APIs verifies validity date windows are in correct format
      - Catalog creation endpoint enforces that catalog names have lowercase alphanumeric characters an underscores only to match UI validation
      - Catalog lookup and deletion APIs are now case-insensitive
    - **Technical Details**: 
      - Added new feature flags:
        - `priorityClasses`: enabling administrators to limit node allocation for workloads like compute, spark-job, and notebook, and manage resources more effectively across namespaces.
        - `iometeSparkLivenessProbe`: adds a liveness probe as part of the default spark template to monitor if Compute Clusters and jobs are healthy and not in a zombie state. Requires all jobs and compute clusters to run `3.5.3-v10` or newer.
      - When launching a compute cluster with AutoScale enabled, the system will now start with a single executor. Additional executors will automatically scale up based on demand, up to the defined maximum limit.
  </Improvements>

  <BugFixes>
    - Fixed Catalog sync Job breaking on Iceberg nested namespaces
    - IOMETE Iceberg REST Catalog returning HTTP 500 instead of HTTP 503 if connection pool is saturated, preventing Iceberg clients from doing retries
  </BugFixes>
</Release>

<Release version="3.4.0" date="Apr 9, 2025">
  <NewFeatures>
    - **Query Monitoring**: Added new query monitoring feature where users can view all running queries and their resource utilization. Active running queries are prioritized at the top for better visibility, with the rest sorted by time. Available in both Admin Panel and Domain page.
      <Img src="/img/getting-started/release-notes/3.4.0/query-monitoring.png" alt="Query Monitoring" />
  </NewFeatures>

  <Improvements>
    - **API Improvements**: 
      - Upgraded IOMETE API Reference tool to support V3 OpenAPI Specifications
      - Data Catalog v2 APIs implemented with extended fields:
        - New APIs for retrieving catalogs with metrics: `totalSchemaCount`, `totalTableCount`, `totalSizeInBytes`, `totalFiles`
        - New APIs to list databases with metrics: `totalTableCount`, `totalViewCount`, `totalSizeInBytes`, `totalFiles`, `failedTableCount`
        - New APIs for getting table details and metadata, making it easier to retrieve tables by name instead of ID
          <Img src="/img/getting-started/release-notes/3.4.0/data-catalog-v2.png" alt="Data Catalog new APIs" />
      - Added new APIs under IAM Service for checking if user or group exists and retrieving group members
        <Img src="/img/getting-started/release-notes/3.4.0/user-group-apis.png" alt="New user/group APIs" />
    - **UI Improvements**: 
      - Improved input formats on UI and API, now supporting spaces, uppercase characters, and increased length limits
        - Special validation rules remain in place for:
          - Spark catalogs (underscores only)
          - Lakehouses (hyphens, max 53 length)
          - Usernames
      - Standardized UI titles for create actions across all pages
      - Added warning on Data Security page to clarify access permissions when using predefined `{USER}` or `public` group
        <Img src="/img/getting-started/release-notes/3.4.0/security-warning.png" alt="Security Warning" />
    - **Technical Details**: 
      - Spark now launches with new listeners for monitoring and collecting metrics for running queries (requires restart)
      - SQL Limit enforcer moved to Spark with fallback to previously used `iom-spark-connect` service, removing a potential bottleneck
      - Removed default `autoBroadcastJoinThreshold` config (Spark default is 10mb)
      - Moved spark-config configmap generation process from Helm to init-job for easier deployment process
      - Added new metric to underlying database to track users' last login time
      - Added new feature flags:
        - `caseInsensitiveIcebergIdentifiers`: Makes all table and database names case insensitive in Iceberg REST Catalog
        - `icebergRestCatalogStrictMode`: Enforces users to create database before creating tables
  </Improvements>

  <BugFixes>
    - Fixed security issue where expiration on policies was not working
    - Restored Manage Catalog permission
    - Fixed issue when creating multi-level database where the separator was replaced by non-UTF(01xf) character, causing problems on storage layer
    - Fixed issue with pagination on Gitlab Repositories
    - Fixed issue where job Resume was triggering jobs even if scheduling time passed
    - Fixed issue with Helm where curly braces on `adminCredentials: {}` caused deployment failure
    - Fixed access issue to systems underlying `default_cache_iceberg` virtual catalog
    - Multiple additional bug fixes and improvements across the platform
  </BugFixes>

  <Deprecations>
    - Data Catalog v1 APIs and Connect Cluster Resource APIs are now deprecated and planned for removal in the next release
  </Deprecations>
</Release>

<Release version="3.2.0" date="Mar 10, 2025">
  <NewFeatures>
    - **Branding**: 
      - Color schemes adjusted to match our new Branding Identity
      - New Login Page with brand colors and our New Logo
        <Img src="/img/getting-started/release-notes/3.2.0/login-page.png" alt="Login Page" />
  </NewFeatures>

  <Improvements>
    - SQL Editor now has "View Logs" functionality to quickly access Compute logs without quitting the page and navigating to Compute / details / logs.
      <Img src="/img/getting-started/release-notes/3.2.0/view-logs.png" alt="View Logs" />
    - Logs Panel is now redesigned, highlighting log levels and keywords like WARN, ERROR, etc. for visual prominence. Made buttons "Scroll to Bottom" and "Copy" more accessible and user-friendly.
      <Img src="/img/getting-started/release-notes/3.2.0/logs.png" alt="Logs" />
    - Added special feature flag for controlling the export/download of SQL Query results into CSV. This enables Enterprise companies to implement enhanced security measures in preventing data breaches within their organizations.
    - Added FeatureFlags into our Deployment Helm Values. Now features like Jupyter Notebooks, ArrowFlight, Data Products (Experimental), and Monitoring can be disabled individually.
      <Img src="/img/getting-started/release-notes/3.2.0/feature-flags.png" alt="Feature Flags" />
    - Removed the custom right-click context menu from the SQL Editor section and restored the standard browser context menu.
    - Hiding non-relevant information from Data Catalog for non-Iceberg tables. Statistics, Partitions, Snapshots, etc. are now only available for Managed Iceberg Tables.
      <Img src="/img/getting-started/release-notes/3.2.0/data-catalog.png" alt="Data Catalog" />
    - Added Breadcrumbs and removed "Back" icons, for improving the navigation experience.
      <Img src="/img/getting-started/release-notes/3.2.0/breadcrumb.png" alt="Breadcrumb" />
    - Improved experience with Git integrations. Users can now add git integration from a single modal. Removed the project ID field for streamlined setup.
      <Img src="/img/getting-started/release-notes/3.2.0/git.png" alt="Git" />
    - Added "Reset Connection" to SQL Editor Menu. During Connection or network problems users can reset their existing connections and reconnect to Compute instance.
      <Img src="/img/getting-started/release-notes/3.2.0/reset-conn.png" alt="Reset Conn" />
    - Added Rename / Duplicate functionalities to SQL Worksheets
      <Img src="/img/getting-started/release-notes/3.2.0/rename.png" alt="Rename" />
    - Significant amount of vulnerabilities remediated across our systems for enhanced security.
    - Upgraded Spark Version to 3.5.4 (prev 3.5.3).
    - Upgraded Apache Iceberg version from 1.6.1 to 1.7.1 in our Spark images.
    - IOMETE is now switching to Azure Container Registry `iomete.azurecr.io/iomete` to enable image immutability and avoid limitations of docker hub.
    - Set default `spark.sql.thriftServer.incrementalCollect=true` Spark config. Can be overridden from Global Spark Settings per domain.
  </Improvements>

  <BugFixes>
    - Fixed hard-coded Kubernetes's Cluster DNS (cluster.local) in some internal network calls
    - Ticket CS-194 - resolved - ServiceAccount page was throwing an internal error when end-users within the same group attempted to access its tokens.
    - CS-166, CS-178 - To address cases where artifacts added using --jars or --packages are not being loaded in the executor, we introduced the property `spark.executor.iomete.loadInitialUserArtifactsForEachSession`. Enabling this property for a compute cluster ensures that each session connecting to Spark will load these artifacts. Please note, this property is currently experimental.
    - Auto-Complete issue fixed in Data Security Policy management page.
  </BugFixes>
</Release>

<Release version="3.1.3" date="Feb 11, 2025">
  <Improvements>
    - Implemented Granular Admin Roles. Admins can now assign specific roles to users for more precise control over platform management.
    - Deleting files from SQL Workspace now does soft delete, allowing users to recover files if needed.
  </Improvements>

  <BugFixes>
    - Fixed migration issue with SQL Workspace.
    - Added configuration property to NGINX Gateway, solving timeout issue with SQL Alchemy library when executing long-running queries.
  </BugFixes>
</Release>

<Release version="3.1.2" date="Feb 07, 2025">
  <BugFixes>
    - Fixed an issue where users could not view access tokens for Service Accounts within the same LDAP group.
  </BugFixes>
</Release>

<Release version="3.0.2" date="Feb 03, 2025">
  <NewFeatures>
    - **Domain-Centric Platform**: All resources, including Compute, Spark Jobs, Data Catalog, and SQL Workspace, are now organized by domains. Each domain can manage its own resources, members, and user roles independently.
    - **New Admin Portal**: A brand-new Admin Portal has been introduced to centralize management, including:
      - Domains and their resources  
      - LDAP and SSO settings  
      - User groups and role management  
      - Compute configurations (node types, volumes, Docker registries)  
      - Spark catalogs and data security policies  
      - Audit and monitoring tools
    - **Unified Compute Clusters**: Lakehouse and Spark Connect have been merged into a single Compute Cluster for improved efficiency. 
      <Img src="/img/getting-started/release-notes/3.1.2/compute.png" alt="Compute" /> 
    - **Arrow Flight JDBC/ODBC Support**: 
      - Added support for Arrow Flight JDBC/ODBC connections for faster and more efficient data transfer.  
      - Introduced a custom IOMETE ODBC Driver over Arrow Flight protocol, enabling seamless integration with Power BI.  
      - The IOMETE ODBC Driver now supports multi-catalog access, allowing users to view and interact with multiple Spark catalogs through a single connection. Previously, each connection was limited to a single catalog.  
        <Img src="/img/getting-started/release-notes/3.1.2/arrow.png" alt="Arrow Flight" />
    - **GitLab Integration**: Domain owners can now seamlessly integrate and manage GitLab repositories within their domains.
      - Adding repositories for collaborative development within the domain.  
      - Viewing repository content and switching branches directly from the platform.  
      - Commit and push functionality is planned for future releases.
    - **Experimental Launch: Data Products**: The Data Products section has been introduced as an experimental feature, providing a structured way to package, manage, and share curated datasets across teams. This feature enables:
      - Domain-driven data product creation, ensuring governance and ownership.
      - Enhanced discoverability, allowing users to find and reuse high-quality data assets.
      
      This marks the first step towards self-service data sharing, with more enhancements planned in future releases.
    - **New Monitoring System**: 
      - A new Monitoring Chart has been introduced, powered by IOMETE-supported Prometheus/Grafana integration.  
      - Pre-configured Grafana Dashboards for built-in monitoring and alerting.
  </NewFeatures>

  <Improvements>
    - **SQL Workspace Redesign**: The SQL Editor has been redesigned for improved usability and organization:
      - Vertical tabs for seamless navigation between:
        - Worksheets
        - Database Explorer
        - Query History
      - Sub-folder support in SQL Workspace for better file organization.  
      - Shared Folders and Git Repositories integration, enabling enhanced collaboration and version control.  
        <Img src="/img/getting-started/release-notes/3.1.2/sql.png" alt="SQL Workspace"/>
    - **Data Catalog Improvements**: The Data Catalog details page has been redesigned, now providing more comprehensive insights.  
      <Img src="/img/getting-started/release-notes/3.1.2/data-catalog.png" alt="Data Catalog"/>
    - **Centralized Security & Catalog Management**: Data Security and Spark Catalog Management are now fully centralized in the Admin Portal, streamlining governance and access control.
    - **Service Account Improvements**: 
      - Restricted login access, preventing unauthorized usage.  
      - Granular token visibility, ensuring that Service Account tokens can only be accessed and managed by members within the same group who hold appropriate roles.
  </Improvements>
</Release>

<Release version="2.2.0" date="November 29, 2024">
  <NewFeatures>
    - **File and Artifact Upload in Spark Jobs**: You can now directly upload files and artifacts to Spark Jobs within the IOMETE Console.
    - **Single-Node Spark Instance**: Introduced a Single-Node Spark instance ideal for development and running small-scale jobs, offering a resource-efficient option.  
      <Img src="/img/getting-started/release-notes/single-node.png" alt="Single Node"/>
    - **Streaming Jobs Management**: Added a dedicated page for managing Streaming Jobs, providing better oversight and control over streaming operations.
    - **Health Monitoring**: Introduced a Health page to overview the state of system components, enhancing system monitoring capabilities.  
      <Img src="/img/getting-started/release-notes/health-page.png" alt="Health Page"/>
    - **Service Accounts Support**: Introduced support for service accounts. Users can mark accounts as service accounts and create tokens for them, which can be used in Spark Jobs and other integrations.
  </NewFeatures>

  <Improvements>
    - **Major Spark Operator Upgrade**: Upgraded the Spark Operator to version 2.0.2, enabling control over multiple data-plane namespaces. The Spark Operator and webhook can now be deployed exclusively to the controller namespace for improved management.
    - **Automatic Catalog Updates**: Any changes to Spark Catalogs are now fetched automatically within 10 seconds, eliminating the need to restart the lakehouse and Spark resources.
    - **Spark Catalog Documentation**: Added a description field to Spark Catalogs for better documentation.
    - **ClickHouse Catalog Support**: Included necessary libraries to support the ClickHouse Catalog, expanding data source compatibility.
    - **Enhanced Data Security**: Implemented more granular data security controls with separated database permissions.
    - **SSO Improvements**: Relaxed mandatory validations for the SSO protocol to enhance compatibility and user experience.
    - **User Management**: Admins can now change or reset users password directly within the platform.
    - **Log Management**: Cleaned up logs by removing unnecessary messages, improving log readability.
  </Improvements>
</Release>

<Release version="2.1.0" date="October 31, 2024">
  <NewFeatures>
    - **Job Marketplace**: Introduced a new Job Marketplace in the IOMETE Console, empowering users to share and explore Spark job templates. Admins can manage, curate, and publish templates directly to the marketplace for streamlined collaboration.
    - **LOG_LEVEL Environment Variable**: Introduced the LOG_LEVEL environment variable, allowing users to independently set log levels for both Spark Jobs and Lakehouses.
    - **SCIM API**: Implemented the System for Cross-domain Identity Management (SCIM) API, facilitating simplified user provisioning and management.
    - **Configurable SQL Query Limits**: Added a configurable Limit property (default value: 100) to the SQL Editor, giving users control over query results.  
      <Img src="/img/getting-started/release-notes/query-limit.png" alt="SQL Limit"/>
  </NewFeatures>

  <Improvements>
    - **Spark History Server Performance**: Improved performance of the Spark History Server, optimizing responsiveness and handling of large workloads.
    - **FAIR Scheduler Configuration**: Added a new global Spark configuration, spark.sql.thriftserver.scheduler.pool, to resolve issues related to the FAIR Scheduler.
    - **Access Token Management Enhancements**: 
      - New System Config for Access Token expiration policy `access-token.lifetime` to set global expiration limits.
      - Users can now set custom expiration times for Access Tokens directly in the UI Console.
      - Added `lastUsed` field for Access Tokens to enhance tracking and security.
    - **Spark Policy Optimization**: Substantial optimizations to the Spark policy download process, ensuring smooth performance in large-scale deployments.
    - **Data Compaction Enhancements**: 
      - Updated the Data-Compaction job to support catalog, database, and table filters, giving users greater control over data organization.
      - Updated Data-Compaction job to support catalog, database, table include/exclude filters.
    - **Query Scheduler Logging**: The Query Scheduler job now logs SQL query results, enabling easier debugging and tracking of job outcomes.
    - **Data Security for Views**: Added support for VIEWs, enhancing data access control options.
  </Improvements>

  <BugFixes>
    - Resolved an issue where the Spark UI link was unresponsive from the SQL Editor page.
    - **Data Security**: Fixed INSERT and DELETE permissions (also covering TRUNCATE operations).
  </BugFixes>
</Release>

<Release version="2.0.1" date="October 14, 2024">
  <Improvements>
    - **Database Driver Support**: Added out-of-the-box support for Oracle and Microsoft SQL Server JDBC drivers.
    - **User Impersonation**: Introduced the "Run as User" property in Spark job configuration, allowing user impersonation for special accounts (e.g., service accounts) when running Spark jobs.
  </Improvements>

  <BugFixes>
    - Resolved an issue with LDAP sync that caused User, Group, and Role Mappings to be removed after synchronization.
    - Fixed an issue in Jupyter Notebook where database queries returned no results.
    - Resolved a failure when querying Iceberg metadata tables due to row-level filtering policies.
    - Fixed LDAP login issue that occurred with case-sensitive usernames.
  </BugFixes>
</Release>

<Release version="2.0.0" date="October 07, 2024">
    :::info
    This release introduces major architectural, functional, and user experience improvements to IOMETE, including significant changes to user and security management, data access and governance, and catalog performance.
    :::
    :::warning Major Release
    This is a major release with significant changes to the architecture and user experience. IOMETE 2.0.0 is not backward compatible with IOMETE 1.22.0 or earlier versions. We recommend reviewing the upgrade documentation carefully before proceeding.
    :::

  <BreakingChanges>
    - **Keycloak Removal**: We have removed `Keycloak` and transitioned all its functionality—`user`, `group`, and `role` management, as well as `LDAP` and `SAML/OIDC Connect` support—directly into IOMETE. This shift centralizes control within IOMETE, enhancing security and simplifying management for large-scale deployments.
      
      Key Improvements:
      - Optimized LDAP support for large-scale user integrations, addressing performance issues experienced with Keycloak.
      - Support for both user-based and group-based synchronization.
      - Service accounts support (users without standard identifiers such as email or first name).

      This change improves performance and simplifies maintenance by reducing external dependencies.

    - **Ranger Removal**: We have removed Apache Ranger, fully integrating its data access policy management functionality within IOMETE. This offers better control, performance, and security while reducing the complexity of managing separate systems.

      Key Benefits:
      - Improved performance and streamlined management of data access policies.
      - Reduced security concerns by eliminating the dependency on open-source Ranger.

  </BreakingChanges>

  <NewFeatures>
    - **Tag-Based Access Control & Masking**: We are introducing Tag-Based Access Control and Tag-Based Masking, simplifying data governance within IOMETE by allowing policies to be triggered automatically based on tags.

      Key Features:
      - Dynamic Policy Activation: Automatically apply access or masking policies based on tags assigned to tables or columns.
      - Tag-Based Access Control: Define user or group access based on tags.
      - Tag-Based Masking: Dynamically apply data masking policies for sensitive data based on tags.

      This feature streamlines governance processes and provides a more efficient solution for large datasets.

    - **Integrated Iceberg REST Catalog**: IOMETE now includes a fully integrated Iceberg REST Catalog, replacing the previous Iceberg JDBC catalog. This upgrade delivers enhanced performance, scalability, and security for Spark jobs, Lakehouse clusters, and SparkConnect clusters.

      Key Benefits:
      - Centralized Caching: Shared metadata cache across all Spark jobs and clusters, improving query resolution times and overall system performance.
      - Reduced Database Load: Pooled connections significantly reduce strain on the Postgres metadata database.
      - Integrated Authentication and Authorization: Supports token-based authentication, OpenConnect, OAuth, and ensures data access policies are enforced across REST catalog interactions.
      - Multi-Catalog Support: Manage multiple catalogs simultaneously for greater flexibility.
      - Openness and Interoperability: Aligns with IOMETE's vision of openness, supporting external platforms like Dremio, Databricks, and Snowflake via standard Iceberg REST protocol.

  </NewFeatures>
</Release>

<Release version="1.22.0" date="September 18, 2024">
  <BreakingChanges>
    - **Deployment Process Changes**: 
      - The `data-plane-base` Helm chart has been deprecated and is no longer required for installation.  
      - `ClusterRole`, previously added for multi-namespace support, has been removed, and the system now uses only namespaced Roles.   
      - Spark-Operator is now deployed separately to each connected namespace.  
      - The process for connecting a new namespace has been updated. Please refer to the Advanced Deployment Guides for more information.
  </BreakingChanges>

  <Improvements>
    - **UI Console Pagination**: Added pagination to user related components on UI Console.
  </Improvements>
</Release>

<Release version="1.20.2" date="September 3, 2024">
  <NewFeatures>
    - **Scheduled Job Suspension**: Added possibility to suspend Scheduled Spark applications.
  </NewFeatures>

  <BugFixes>
    - Fixed issue with private docker repos not being visible on UI.
  </BugFixes>
</Release>

<Release version="1.20.0" date="August 26, 2024">
  <NewFeatures>
    - **Centralized Secret Management**: Users can now create and manage secrets centrally from the settings page and inject them into Spark applications. Supports integration with Kubernetes and HashiCorp Vault for storing secrets. Learn more [here](/user-guide/secrets).
    - **Multi-Namespace Support**: Spark resources can now be deployed across different namespaces, enhancing multi-tenant and organizational capabilities.
    - **Iceberg REST Catalog Support**: Added support for the Iceberg REST Catalog, expanding the range of catalog integrations.
    - **JDBC Catalog Support**: Introduced support for JDBC Catalog, allowing connections to a wider array of databases.
    - **Catalog-Level Access Control**: Security improvements now allow access control to be managed at the catalog level for more granular permissions management.
  </NewFeatures>

  <Improvements>
    - **Spark Connect Logging**: Added Logs Panel for Spark Connect.
    - **Spark Job API Enhancement**: Added the ability to override `instanceConfig` in the Spark job API.
  </Improvements>

  <BugFixes>
    - Resolved an issue related to `tmpfs` storage.
  </BugFixes>
</Release>

<Release version="1.19.2" date="August 5, 2024">
  <Improvements>
    - **Spark Operator Performance**: Optimized performance of spark-operator for handling large numbers of Spark job submissions.
  </Improvements>
</Release>

<Release version="1.19.0" date="July 31, 2024">
  <NewFeatures>
    - **Spark Applications**: Introduced a new Spark Applications page featuring a zoomable timeline chart. This enhancement allows for easy tracking and visualization of applications across all Spark jobs.  
      <Img src="/img/getting-started/release-notes/spark-apps.png" alt="Spark Applications"/>
    - **Persistent Volume Claim (PVC) Options**: When creating a Volume, you can now choose the "Reuse Persistent Volume Claim" and "Wait to Reuse Persistent Volume Claim" options on a per-PVC basis. This feature allows for customized volume configurations for different lakehouse and Spark resources, providing greater flexibility and control over resource management.
      <Img src="/img/getting-started/release-notes/volumes-reusable-pvc.png" alt="PVC Volume"/>
  </NewFeatures>

  <Improvements>
    - **UI Restructuring**: Restructured sidebar menu in the IOMETE Console.
      <Img src="/img/getting-started/release-notes/sidebar.png" alt="Sidebar"/>
  </Improvements>
</Release>

<Release version="1.18.0" date="July 16, 2024">
  <Improvements>
    - **SQL Editor Enhancements**: 
      - Added cell expand to the SQL Editor result grid. You can double click on the cell with multi-line value to expand it.
      - Added import/download functionality to the worksheets.
      - UI / Design improvements in SQL Editor.
  </Improvements>

  <BugFixes>
    - Fixed issue with `explain ...` sql statement.
    - Fixed issue with DBeaver and Power BI integrations.
  </BugFixes>
</Release>

<Release version="1.17.0" date="July 8, 2024">
  <NewFeatures>
    - **Data-Catalog Explorer**: Launched beta version of Data-Catalog Explorer (Available in the Data-Catalog menu: from right-top side choose Explorer)
  </NewFeatures>

  <Improvements>
    - **SQL Editor Database Explorer**: 
      - Added partitions folder, you can view table partition columns.
      - Added Iceberg View support. `view` folder now available for iceberg catalogs
      - Improved error messaging in SQL Editor
      - Added item "Open in explorer" to the right-context menu. You can open the selected table in the Data-Catalog Explorer to view detailed information and snapshots
      - Redesigned result charts
    - **System Information**: Added Spark / Iceberg / Scala version information to the Data-Plane Information page in the Settings menu
    - **Spark Job**: Improved Cron editor in Spark Job configuration
    - **Design Improvements**: Overall design improvements: slowly moving to a more compact design
  </Improvements>

  <BugFixes>
    - Fixed issue where nessie catalog displayed wrong list of databases/tables in the SQL Explorer
    - Fixed "Invalid YearOfEra" issue during Registration of Iceberg Tables.
  </BugFixes>
</Release>

<Release version="1.16.0" date="July 1, 2024">
  <NewFeatures>
    - **Nessie Catalog Support**: Added Nessie catalog support `Beta`
  </NewFeatures>

  <Improvements>
    - **Spark Operator Updates**: Updated spark-operator with performance optimizations and bug fixes
      - Enhances overall system stability and efficiency
    - **Node Type Validation**: Implemented stricter validation for Node Types
      - CPU: Minimum 300 milli-cores
      - Memory: Minimum 900 MiB
      - Ensures compliance with Spark requirements for optimal performance
    - **UI Enhancements**: Various UI improvements for better user experience
  </Improvements>

  <BugFixes>
    - Resolved issue with "STARTING" status in Spark Jobs
      - Improves job status accuracy and monitoring
  </BugFixes>
</Release>

<Release version="1.15.0" date="June 24, 2024">
  <Improvements>
    - **Spark Operator Enhancements**: 
      - Improved performance to handle ~1000 Spark Job submissions per minute
      - Fixed conflict issues when submitting Spark jobs via API
      - Added comprehensive metrics to Spark run details view
      - Implemented Timeline (beta) feature for tracking status changes
      - Integrated Kubernetes events for Spark Resources (Run, Lakehouse)
    - **Job Management**: 
      - Introduced Job retry policy
      - Spark run metrics now available during "running" state
      - Implemented periodic garbage collection for failed jobs in Kubernetes
      - Added support for job run tags and filtering by tag
      - Introduced option to re-trigger runs with the same configuration
    - **Monitoring and Logging**: 
      - Added support for Splunk logging
      - Implemented new System Config in UI Console
      - Added "Spark Jobs alive time" to new "System Config" page
      - Separated Driver and Executor task durations
      - Display summary of total running/complete/pending runs on Spark job page
      - Spark job log view now auto-scrolls to bottom when new logs are added
      - Implemented "Spark Jobs alive time" configuration
    - **UI/UX Enhancements**: 
      - Added time filter to Job Runs
      - Displaying Scheduler Next Run information on UI
      - Added ID to Spark Run Details page
    - **Performance Optimizations**: Fixed long job names causing Spark driver service name conflicts
  </Improvements>

  <BugFixes>
    - Fixed issue where Spark UI occasionally failed to update
    - Resolved Spark History redirection issue (now opens correct page on first load)
    - Addressed Spark driver service name conflicts caused by long job names
  </BugFixes>
</Release>

<Release version="1.14.0" date="June 13, 2024">
  <BugFixes>
    - **Ranger Audit**: Ranger Audit now working as expected. Page added to Data Security section in IOMETE Console.
    - Fixed issue with PowerBI integration.
  </BugFixes>
</Release>
