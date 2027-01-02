---
title: Creating a Cluster
description: Step-by-step guide to creating a compute cluster, covering the General, Configurations, Dependencies, Docker settings, Resource tags, and Review & Create tabs.
sidebar_label: Creating a Cluster
last_update:
  date: 01/02/2027
  author: Abhishek Pathania
---

import Img from '@site/src/components/Img';

Creating a dedicated cluster for each workload ensures isolation, eliminates resource contention, and delivers consistent performance. The setup process is simple and takes about a minute. Here's how to create a compute cluster:

1. Go to the **Compute** page.
2. Click **New compute cluster** in the top-right corner.
3. Walk through the six tabs: **General**, **Configurations**, **Dependencies**, **Docker settings**, **Resource tags**, and **Review & Create**.
4. On **Review & Create**, verify the summary and click **Create**.

Move between tabs with **Previous** and **Next**, or click any tab directly. To skip ahead, click **Review & Create** at the bottom of any tab. IOMETE validates the form when you click **Create**. If a field is missing or invalid, the form opens the first tab with a problem and marks each affected tab with a warning icon. **Create** stays disabled while **Query acceleration** or **Data cache** is on and the selected Docker image doesn't support it.

## General Tab

This is where you set identity, sizing, and scaling for the cluster.

- **Name** (required): A unique name using lowercase letters, numbers, and hyphens. Must start and end with a letter or number. Can't be changed after creation.

  :::info Naming Constraints
  Maximum 53 characters. Pattern: `^[a-z0-9]([-a-z0-9]*[a-z0-9])?$`.
  :::

- **Description** (optional): A short explanation of the cluster's purpose.

- **Resource group** (required): Links the cluster to a [resource group](../iam/ras/ras.md) that defines who can access it. Can't be changed after creation.

- **Deploy to Kubernetes namespace** (required): Kubernetes namespace where the cluster runs, grouped by data plane. Only namespaces available to your account appear.

<Img src="/img/user-guide/compute-clusters/create-general.png" alt="Create compute cluster -- General tab" maxWidth="700px" />

### Instance

- **Deployment type**: Choose between:
  - **Standard** (default): Uses separate driver and executor pods.
  - **Single node**: Runs only the Spark driver. One **Node** card replaces the **Driver** and **Executors** cards.

**Driver** card:

- **Node** (required): The [node type](../node-types/node-type-sizing.md) assigned to the Spark driver. The driver coordinates executors and handles incoming connections.

- **Volume**: Scratch storage for the driver. The default, **Node disk**, uses the disk of the Kubernetes node. You can pick an on-demand PVC [volume](../volumes.md) instead.

**Executors** card (Standard only):

- **Node** (required): The [node type](../node-types/node-type-sizing.md) used for executor pods.

- **Spot** (optional): Runs executors on spot or preemptible instances to reduce cost. Appears only if the selected node type allows spot instances.

- **Min count** and **Max count** (required): The range auto scaling works in. The minimum can't exceed the maximum. With auto scaling disabled, a single **Count** field replaces them.

- **Auto scaling**: Enabled by default. Executors scale down to the minimum count after the configured idle period and scale back up when a query runs. Idle timeout options range from 1 minute to 3 hours. Default is 30 minutes. Select **Disabled** to keep executors running continuously.

  :::tip Keep Auto Scaling Enabled
  You're only billed for executors in the `Running` state. Scale-up takes 10 to 15 seconds with a hot pool, or 1 to 2 minutes otherwise.
  :::

- **Volume** (required): Storage for executor shuffle and temporary data. See [Volumes](../volumes.md) for configuration details.

- **Data cache** (optional, beta): A volume on which each executor keeps the Iceberg data it reads, so repeated queries skip object storage. On a single-node cluster, this field is in the **Node** card and the driver keeps the cache. Appears only while the `dataCache` feature flag is on. See [Data Cache](./data-cache.md).

**Query acceleration** (optional): Runs Spark SQL through Comet, a native vectorized engine, with no changes to your SQL. Needs a Spark 4 or later image and a Standard cluster.

<Img src="/img/user-guide/compute-clusters/create-instance.png" alt="Instance section of the General tab, with the Driver, Executors, and Query acceleration cards" maxWidth="700px" />

## Configurations Tab

Use this tab to tune Spark behavior, inject secrets, and set JVM options without rebuilding a Docker image.

- **Environment variables**: key-value pairs injected at runtime, supporting both plain text and secret-backed values.
- **Spark config**: standard Spark properties (for example, `spark.executor.memoryOverhead = 512m`). Also supports secrets.
- **Arguments**: command-line arguments passed to the Spark application.
- **Java options**: JVM flags for driver and executor processes (for example, `-XX:+UseG1GC`).

<Img src="/img/user-guide/compute-clusters/create-configs.png" alt="Create compute cluster -- Configurations tab" maxWidth="700px" />

## Dependencies Tab

Pull in external JARs, Python packages, and Maven artifacts at Spark startup.

- **Jar file locations**: URLs or paths to JAR files on the classpath (for example, `https://repo.example.com/my-udf.jar`).
- **Files**: URLs or paths to additional files available at runtime.
- **PY file locations**: Python files (`.py`, `.egg`, or `.zip`) for PySpark (for example, `local:///app/package.egg`).
- **Maven packages**: Maven coordinates resolved at startup (for example, `org.apache.spark:spark-avro_2.13:4.2.1`).

To add a JDBC driver for an external catalog, see [JDBC Drivers](../spark-catalogs/external-jdbc-drivers.md).

<Img src="/img/user-guide/compute-clusters/create-dependencies.png" alt="Create compute cluster -- Dependencies tab" maxWidth="700px" />

## Docker Settings Tab

Override the default Spark runtime image here. The **Docker image** field (optional) lists the Spark image versions available in your deployment. If you leave it empty, the cluster runs the platform default.

<Img src="/img/user-guide/compute-clusters/create-docker.png" alt="Create compute cluster -- Docker Settings tab" maxWidth="700px" />

## Resource Tags Tab

Attach **Resource tags** (key-value metadata pairs) to categorize the cluster. Tags show up on the detail page and are handy for cost allocation or operational filtering.

<Img src="/img/user-guide/compute-clusters/create-tags.png" alt="Create compute cluster -- Resource tags tab" maxWidth="700px" />

## Review & Create Tab

This tab shows a read-only summary of your configuration. Look it over, and if anything needs adjusting, click the relevant tab to go back. When everything looks correct, click **Create**.

If creation succeeds, IOMETE provisions the cluster and redirects you to its detail page. If the cluster name is already taken, you're returned to the **General** tab with a validation error. If resource quotas are exceeded, the form highlights the affected fields with error messages. See [Namespace Quotas](../namespace-quotas.md#checking-quota-before-creating-a-resource).

<Img src="/img/user-guide/compute-clusters/create-review.png" alt="Create compute cluster -- Review & Create tab" maxWidth="700px" />
