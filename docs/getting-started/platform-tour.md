---
title: Platform Tour
sidebar_label: Platform Tour
description: A high-level tour of the IOMETE platform covering compute, SQL Editor, Spark jobs, Data Catalog, and more.
last_update:
  date: 01/02/2027
  author: Abhishek Pathania
---

import Img from '@site/src/components/Img';

The IOMETE interface has three areas:

1. **User Menu** (top-left): manage your account, access platform administration, and get help.
2. **Navigation Menu** (left sidebar): move between sections like Engine, Workspace, and Monitoring, covered below.
3. **Content** (center): where the selected section's page loads and where you do your work.

<Img src="/img/getting-started/platform-tour/dashboard-page.png" alt="IOMETE Platform layout"/>

## Home

The Home page is your starting point after login. It displays [recently viewed resources](/user-guide/recently-viewed), a [namespace quota](/user-guide/namespace-quotas) overview, and links to the user guides, integrations, the API reference, and customer support.

<Img src="/img/getting-started/platform-tour/home-page.png" alt="Home page" maxWidth="900px"/>

## Engine

Every workload on IOMETE needs compute resources. The Engine section is where you provision and manage them.

### Compute

Compute clusters are pools of dedicated resources (CPU and memory) that run your queries. You'll need at least one before using the SQL Editor.

<Img src="/img/getting-started/platform-tour/lakehouse-page.png" alt="Compute page" maxWidth="900px"/>

The [Compute Clusters](/user-guide/compute-clusters/overview) guide covers configuration in detail.

### Jupyter Containers

Jupyter Containers provide containerized JupyterLab environments inside the platform. Each container has persistent storage and connects to compute clusters via Spark Connect, so you can explore data, prototype ETL pipelines, and develop ML models interactively.

<Img src="/img/getting-started/platform-tour/notebook-page.png" alt="Jupyter Containers page" maxWidth="900px"/>

More in the [Jupyter Containers](/user-guide/notebook/jupyter-containers) guide.

## Workspace

Most of your day-to-day SQL work happens in the [Workspace](/user-guide/sql-editor/workspaces) section.

### SQL Editor

The SQL Editor is where you write and run queries. The left icon bar switches between three panels:

- **[Worksheets](/user-guide/sql-editor/worksheets)**: file tree that organizes worksheets and dashboards into personal or shared workspaces.
- **[Database Explorer](/user-guide/sql-editor/database-explorer)**: browse catalogs, schemas, tables, views, and columns.
- **[Query History](/user-guide/sql-editor/query-history)**: logs every query you run, with time range and status filters. Click a past query to see its SQL, details, and results.

Before running a query, select a compute cluster and namespace from the top bar. The editor autocompletes database objects as you type. Results display as tables or charts. Build **[Dashboards](/user-guide/sql-editor/dashboards)** from your results and export them to PDF.

<Img src="/img/getting-started/platform-tour/sql-editor-page.png" alt="SQL Editor page" maxWidth="900px"/>

Learn more in the [SQL Editor](/user-guide/sql-editor/worksheets) guide.

### Schedules

Schedules run saved SQL queries on a recurring basis. Create one from any worksheet, then track its runs here. This feature is in beta.

<Img src="/img/getting-started/platform-tour/schedules.png" alt="Schedules page" maxWidth="900px"/>

## Applications

Whether you're running one-off batch jobs or long-lived streams, the Applications section tracks all your Spark workloads in one place.

### Spark Applications

This page charts every Spark application run with interactive visualizations. Filter by time range, namespace, resource group, user, status, or tags to spot issues quickly.

<Img src="/img/getting-started/platform-tour/spark-applications.png" alt="Spark Applications page" maxWidth="900px"/>

More in the [Spark Jobs](/user-guide/spark-jobs/creating-spark-job) guide.

### Streaming Jobs

Spark Structured Streaming workloads live here. Create, monitor, and scale long-running streaming jobs that process data continuously as it arrives.

<Img src="/img/getting-started/platform-tour/streaming-jobs.png" alt="Streaming Jobs page" maxWidth="900px"/>

### Job Templates

Job Templates define reusable Spark job configurations. Browse the built-in marketplace for ready to use templates, or create your own.

<Img src="/img/getting-started/platform-tour/job-templates.png" alt="Job Templates page"/>

The [Getting Started with Spark Jobs](/user-guide/spark-jobs/creating-spark-job) guide has a full walkthrough.

## Ingestion

### Event Streams

Event Streams ingest events over HTTP and write them to Apache Iceberg tables in near real time. Deploy an ingestion endpoint, point your applications at it, and query the data with SQL. No message queues or extra infrastructure required. This feature is in beta.

<Img src="/img/getting-started/platform-tour/event-streams.png" alt="Event Streams page" maxWidth="900px"/>

Details in the [Event Stream](/user-guide/event-stream) guide.

## Governance

As your data grows, finding and understanding tables gets harder. The **Data Catalog** page organizes table metadata across five tabs:

- **Data Catalog**: full-text search across all tables, with filters for catalogs, schemas, and classifications.
- **Data Explorer**: hierarchical browsing through catalogs, namespaces, and tables, plus views of columns, partitions, and snapshots.
- **Favorites**: quick access to your bookmarked tables.
- **Classifications**: manage classification tags applied to data assets.
- **Classification Requests**: review and approve requests to add or modify classifications.

<Img src="/img/getting-started/platform-tour/catalog-search.png" alt="Data Catalog search"/>

The [Data Catalog](/user-guide/data-catalog/overview) guide covers everything in detail.

Owners of a private domain can also see **Data Products**, where private domains share selected table columns with each other. This feature is in beta.

## Monitoring

### Query Monitoring

Keeping tabs on what's running across your clusters prevents bottlenecks. This view lists running and finished queries across your compute clusters, so you can spot long-running, stuck, or failed queries early. By default, it shows your own queries from the last day.

<Img src="/img/getting-started/platform-tour/query-monitoring.png" alt="Query Monitoring page" maxWidth="900px"/>

### Table Maintenance

This page lists the maintenance runs of your Iceberg tables, such as compaction and snapshot expiry, across all catalogs. This feature is in beta.

<Img src="/img/getting-started/platform-tour/table-maintenance.png" alt="Table Maintenance page" maxWidth="900px"/>

More in the [Table Maintenance](/user-guide/table-maintenance/overview) guide.

## Resource Groups

When different teams share the same platform, you need fine-grained access control. Resource groups collect related resources (compute clusters, Spark jobs, Jupyter Containers, etc.) and assign permissions per group. That way, you control who can create, manage, or use each resource.

<Img src="/img/getting-started/platform-tour/resource-bundles.png" alt="Resource groups page" maxWidth="900px"/>

More in the [Resource Groups](/user-guide/ras/resource-bundles) guide.

## Settings

Your access tokens and the configuration of your domain live in Settings, organized into three groups:

- **General Info**: domain details, cloud provider, runtime and Spark versions.
- **Profile**: Access Tokens.
- **Domain**: Members, Roles, Spark Settings, Spark Catalogs, Data Security (only for owners of a private domain), Docker Settings, Secret Settings (**Secrets** and **Vault Integrations**), Node Types, Volumes, Namespaces, Storage Configs, Git Integration, and [Webhooks](/user-guide/webhook-notifications).

Open Settings from the left sidebar or the user menu.

<Img src="/img/getting-started/platform-tour/settings.png" alt="Settings page" maxWidth="900px"/>

## Admin Portal

Platform administrators manage users, security, and infrastructure from the Admin Portal. Access it through the user menu.

- **Domains**, **Data Planes**, and **Monitoring**: manage domains and data planes, and check the health and usage of the platform.
- **IAM**: [Users](/user-guide/users), [Groups](/user-guide/groups), Admin Roles, [LDAP](/user-guide/ldap-configuration), and [Single Sign-on](/user-guide/single-sign-on).
- **Data Governance**: [Spark Catalogs](/user-guide/spark-catalogs/overview), [Data Security](/user-guide/data-security/overview) policies, Audit, and Data Products (beta).
- **Compute**: [Node Types](/user-guide/node-types/overview), [Volumes](/user-guide/volumes), [Namespaces](/user-guide/namespace-quotas), and [Docker Settings](/user-guide/private-docker-registry).
- **Administration**: System Config, Event Logs, [Email Config](/user-guide/email-settings), Webhooks, [Feature Flags](/user-guide/feature-flags/overview), and Orphaned Resources.

<Img src="/img/getting-started/platform-tour/admin-portal.png" alt="Admin Portal page" maxWidth="900px"/>

:::info Feature Availability
Some features (Jupyter Containers, Schedules, Event Streams, Data Products, Webhooks, and Orphaned Resources) may not be visible depending on your deployment configuration.
:::
