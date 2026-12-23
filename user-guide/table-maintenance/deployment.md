---
title: Kubernetes Deployment
description: Tune the iom-maintenance service — resource limits and archival configuration.
sidebar_label: Deployment
last_update:
  date: 12/23/2026
  author: Vugar Dadalov
---

This section covers deployment and tuning for Kubernetes administrators. The `iom-maintenance` service is always deployed, so there is no feature flag to enable.

## Resource Defaults

Tune CPU and memory limits for the `iom-maintenance` service via Helm:

```yaml
services:
  maintenance:
    resources:
      requests:
        memory: "1000Mi"
        cpu: "2000m"
      limits:
        memory: "1000Mi"
        cpu: "2000m"
```

:::warning Requests and limits must match
Set `requests` and `limits` to the same values. Mismatched values can cause maintenance operations to run in loops.
:::

## Archival Configuration

Completed maintenance runs are archived to Iceberg tables for long-term retention. Configure via Helm:

```yaml
services:
  maintenance:
    archival:
      enabled: true
      retentionDays: 30
```

How archival works:

- **Schedule**: archival runs every hour.
- **What moves**: finished runs older than `retentionDays` are moved in batches of 500.
- **Where they go**: three Iceberg tables in `spark_catalog.iomete_system_db`:
  - `maintenance_evaluation_runs`
  - `maintenance_execution_runs`
  - `maintenance_sql_runs`

:::note
Archived runs no longer appear in the console's run history. To see runs older than `retentionDays`, query the archive tables in the SQL Editor.

From 4.2.0, only users with the **Data Security and Audit Manager** or **Read-Only Admin** [admin role](../iam/admin-roles.md), and the data plane's admin user, can read the archive tables. Other users can't read, change, or drop them, and no data security policy can give them access.
:::
