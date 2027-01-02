---
title: Creating Spark Job
sidebar_label: Creating Spark Job
description: Learn how to run your first Spark Job on the IOMETE platform using PySpark. Follow our step-by-step guide and get started with Spark Jobs today!
last_update:
  date: 01/02/2027
  author: Ujjawal Khare
---

import Img from '@site/src/components/Img';
import { Plus, Code } from "@phosphor-icons/react";


Each Spark Job runs as an isolated Spark application with its own driver and (optionally) executors. Here's how to create one:

1. In the left sidebar, under **Applications**, click **Job Templates**.
2. Click <button className="button button--primary button-iom"><Plus size={16} /><b>New job template</b></button> in the top-right corner.
3. Fill in the tabs described below: **General**, **Application**, **Configurations**, **Dependencies**, **Resources**, and **Execution**.
4. On **Review & Create**, check the summary and click <button className="button button--primary button-iom">Create</button>.

Move between tabs with **Previous** and **Next**, click any tab directly, or click **Review & Create** at the bottom of any tab to skip ahead.

On **Review & Create**, you can also click the <button className="button button--primary button-iom"><Code size={16} /></button> button next to Create to view the equivalent cURL command for API-based creation.

## General Tab

- **Name** (required): A name for the job, e.g. `sample-job`. Allowed characters: alphanumeric, dashes, underscores, dots, and spaces. Must start and end with a letter or number, 255 characters at most. Can't be changed after creation.
- **Description** (optional): A brief explanation of what the job does.
- **Resource group** (required): The [resource group](/user-guide/ras/resource-bundles) that defines who can access this job. Can't be changed after creation.
- **Deploy to Kubernetes namespace** (required): The Kubernetes namespace the job runs in. Auto-selects if only one namespace exists.
- **Run as user** (required): The user identity the job runs under. Defaults to the currently logged-in user.

<Img src="/img/guides/spark-job/job-create-general.png" alt="Create job template -- General tab" maxWidth="700px"/>

## Application Tab

Define the code the job runs. See [Application Config — Application](./spark-application-config.md#application) for details.

- **Application type**: Select **Python** (default) or **JVM** (Java, Scala).
- **Docker registry** and **Docker image** (required): Select the registry from the dropdown (use `default` for IOMETE's built-in registry or choose a [private Docker registry](/user-guide/private-docker-registry)), then enter the image and tag (e.g. `iomete/sample-job:1.0.0`).
- **Main class** (required, JVM only): The fully qualified class name, e.g. `org.example.MyApp`. Hidden for Python jobs.
- **Main application file** (required): The entry point of the job. For PySpark: `local:///app/job.py`. For JVM jobs, use `spark-internal` if the class is already in the classpath.

<Img src="/img/guides/spark-job/job-create-application.png" alt="Create job template -- Application tab" maxWidth="700px"/>

## Configurations Tab

Tune Spark behavior and inject runtime settings without rebuilding a Docker image. See [Application Config — Configuration](./spark-application-config.md#configuration) for details.

- **Environment variables**: Key-value pairs injected at runtime. Supports both plain text and secret-backed values.
- **Spark config**: Standard Spark properties (e.g. `spark.executor.memoryOverhead = 512m`). Also supports secrets.
- **Arguments**: Command-line arguments passed to the Spark application.
- **Java options**: JVM flags for driver and executor processes.
- **Config maps**: Configuration files mounted into the job's pods. Enter a file path and the content for each one.

<Img src="/img/guides/spark-job/job-create-configurations.png" alt="Create job template -- Configurations tab" maxWidth="700px"/>

## Dependencies Tab

Pull in external code and packages at Spark startup. See [Application Config — Dependencies](./spark-application-config.md#dependencies) for details.

- **Jar file locations**: URLs or paths to additional JAR files.
- **Files**: URLs or paths to additional data files.
- **PY file locations**: Python files (`.py`, `.egg`, or `.zip`) for PySpark.
- **Maven packages**: Maven coordinates resolved at startup (e.g. `org.apache.spark:spark-avro_2.13:4.2.1`).

<Img src="/img/guides/spark-job/job-create-dependencies.png" alt="Create job template -- Dependencies tab" maxWidth="700px"/>

## Resources Tab

Configure compute resources for the job. See [Application Config — Instance](./spark-application-config.md#instance-configuration) for details.

- **Deployment type**: Choose **Standard** (clustered, with separate driver and executors) or **Single node** (lightweight, single machine).
- **Node driver** (required): The [node type](/user-guide/node-types/overview) for the Spark driver.
- **Node executor** and **Executor count** (Standard only): The [node type](/user-guide/node-types/overview) for executors and how many to run.
- **Driver volume**: Scratch storage for the driver. The default is **Node disk**.
- **Executors volume** (required): The [volume](/user-guide/volumes) executors use for shuffle and temporary data. Also required for **Single node**.
- **Resource tags** (optional): Key-value labels applied to the job's Kubernetes resources. Must follow [Kubernetes label syntax](https://kubernetes.io/docs/concepts/overview/working-with-objects/labels/#syntax-and-character-set).

<Img src="/img/guides/spark-job/job-create-resources.png" alt="Create job template -- Resources tab" maxWidth="700px"/>

## Execution Tab

This tab controls when the job runs and what happens when it fails.

- **Schedule**: **None** (default, run on demand), **Interval** (e.g. every 5 minutes), or **Cron** expression for recurring execution. See [Application Config — Schedule](./spark-application-config.md#schedule) for details.
- **Concurrency**: What happens when a run starts while another run of this job is active: **Allow**, **Replace**, or **Forbid** (default). Applies to scheduled, manual, and API runs. With the **Legacy** deployment flow, it applies to scheduled runs only.
- **Restart policy**: **Never** (default), **Always**, or **OnFailure**. With **OnFailure**, you also set retry counts and intervals for submission and runtime failures. See [Application Config — Restart Policy](./spark-application-config.md#restart-policy) for details.
- **Max execution duration in seconds** (required): The maximum time a job run is allowed to execute before it is terminated. Minimum 60 seconds. Defaults to the global limit set by your administrator and can't exceed it.
- **Deployment flow**: **Priority-Based** (default) or **Legacy**.
- **Priority** (Priority-Based only): **Normal** or **High**. Only domain owners can select **High**. See [Job Orchestrator](./job-orchestrator.md) for details.

<Img src="/img/guides/spark-job/job-create-execution.png" alt="Create job template -- Execution tab" maxWidth="700px"/>

## Review & Create Tab

This tab shows a read-only summary of your configuration. If anything needs a change, click the relevant tab to go back. When everything looks correct, click **Create**.

<Img src="/img/guides/spark-job/job-create-review.png" alt="Create job template -- Review & Create tab" maxWidth="700px"/>

## Running a Spark Job

Once the Spark Job is created, you are redirected to the job detail page. The detail page has three tabs:

- **Details**: Shows job configuration: name, schedule, compute resources, namespace, metadata, and advanced settings.
- **Applications**: Lists all job runs with status, filters, and the **Run** button.
- **Notifications**: Set up email and [webhook](../webhook-notifications.md) notifications for job events.

To run the job, go to the **Applications** tab and click the **Run** button. A new run will appear in the applications list.

<Img src="/img/guides/spark-job/job-list.png" alt="Applications tab of a job template, showing a completed run"/>

You can monitor the run status directly in the applications list. Click on a run to view its logs, metrics, and events. The time range selector on the **Logs** tab goes back 14 days at most. For older logs, open **Log settings** and click **Download all logs**, which goes back 30 days. From 4.2.0, for a run that ended more than 30 days ago, the **Logs** tab shows "Logs are no longer available for this run."

<Img src="/img/guides/spark-job/job-run-view.png" alt="Spark Job Run Details"/>

## Managing Spark Jobs

Click **Configure** in the top-right corner of the job page to edit the job's settings (application, resources, schedule, and more). Open the **⋮** menu next to it for the other actions:

- **Suspend / Resume**: Pause or resume a scheduled job's automatic runs. Appears only for scheduled jobs.
- **Duplicate**: Create a new job pre-filled with this job's configuration.
- **Copy**: Copy the job's ID, name, or URL.
- **API operations**: View cURL commands for getting job details, executing the job, listing runs, and deleting the job. **Preview JSON**, in the same submenu, shows the job template as JSON.
- **Delete**: Permanently remove the job.

<Img src="/img/guides/spark-job/job-options.png" alt="Actions menu of a job template" maxWidth="700px"/>

:::info ACCESS TOKEN
To use the API, you need an [access token](/user-guide/access-tokens/personal). Open **Settings** and click **Access Tokens** under **Profile**.
:::
