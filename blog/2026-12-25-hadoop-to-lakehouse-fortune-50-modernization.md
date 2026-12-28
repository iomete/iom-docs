---
title: "From Hadoop to Lakehouse: How a Fortune 50 Company Modernized with IOMETE"
description: "How a Fortune 50 company modernized 150+ Spark pipelines and 700+ Hive tables from Hadoop to an open lakehouse on IOMETE, mostly with configuration changes, and what it learned."
slug: hadoop-to-lakehouse-fortune-50-modernization
authors: alokh
topic: migration
format: deep-dive
cover:
  theme: apricot
  kicker: Case study
  big: "Hadoop → Lakehouse"
  caption: "150+ pipelines, a month early"
keywords: [hadoop modernization, hadoop migration, data platform modernization, hdfs to iceberg, spark on kubernetes, on-prem lakehouse]
hide_table_of_contents: false
last_update:
  date: 2026-12-25
  author: Alokh Pullanikkatt
---

import Img from '@site/src/components/Img';

Many enterprises still run their analytics on Hadoop: Spark on YARN, Hive tables on HDFS, and clusters that grow by adding nodes. A Fortune 50 technology company decided to modernize its whole Hadoop estate into an open lakehouse on IOMETE, and set a fixed date to retire the Hadoop platform.

In one business unit's program, all 150+ data pipelines were done about a month before that date: about 135 run on IOMETE today and the rest were retired. More than 700 Hive tables now live as Apache Iceberg tables on object storage.

This post covers what modernizing changed, how the program ran, the problems we solved along the way, and what we'd tell any team planning the same move.

{/* truncate */}

Most of the Spark code moved with configuration changes, not rewrites. The hard parts were in the plumbing: write paths and streaming checkpoints that assumed HDFS, and how jobs get packaged and deployed. Each had a repeatable fix.

## From Hadoop to an Open Lakehouse

IOMETE's lakehouse is built on Spark, the engine most Hadoop teams already use. It keeps the code teams have, and modernizes everything around it: open Iceberg tables on object storage in place of Hive tables on HDFS, compute on Kubernetes, and one web console for data and platform teams, all on-premises.

In practice, this is what the move meant for the company's data and platform teams:

- **An integrated lakehouse.** Data teams write SQL, run and schedule Spark jobs, browse the catalog and manage access from one console, all on the same open Iceberg tables. Platform teams install and upgrade it with a single Helm chart, like any other Kubernetes application.
- **Compute and storage scale apart.** Data lives in an S3-compatible object store and Spark runs on Kubernetes. Adding compute no longer means adding disks, and storage growth no longer means adding nodes.
- **An open table format.** Iceberg brings ACID writes, schema evolution, time travel and hidden partitioning. Any engine that reads Iceberg can read the data.
- **Spark jobs that just run.** You define a job once in the console or through the API, and IOMETE handles submission, scheduling, retries and monitoring. This customer drives it from GitLab CI/CD, so the same job definition runs in dev, test and prod.
- **Built for on-premises.** Modernizing didn't mean moving to the cloud. IOMETE is designed to run inside your own data center, air-gapped environments included.
- **Room to grow.** An Iceberg REST catalog on object storage opens the door to credential vending and pre-signed URLs, so tools could get scoped, short-lived access to exactly the data they need.

| Layer | Hadoop platform | IOMETE lakehouse |
| -- | -- | -- |
| Resource manager | YARN on VMs | Kubernetes, on-premises |
| Storage | HDFS, storage tied to compute | Any S3-compatible object store |
| Table format | Hive tables on HDFS | Apache Iceberg |
| Spark jobs | `spark-submit` from edge nodes, scheduled by an external tool | Defined once in the console or API; IOMETE runs, schedules and monitors them |
| Streaming checkpoints | HDFS | S3-compatible object storage |
| Job sizing | Cores and memory set in each job's code or config | Set on the job definition, per environment |
| Day-to-day tools | A cluster manager for admins, plus separate tools for SQL, security, lineage and job monitoring | One console for admins and data teams |

## How the Modernization Ran

The company ran it as a time-boxed program: business units were grouped into three waves, each with its own end date, and the last wave ended on the date set to retire the Hadoop platform. A central platform team owned planning, technical guidance, onboarding, capacity and production support. Each application team moved its own jobs, using shared templates and runbooks. That let many teams move in parallel without the platform team becoming a bottleneck.

The platform team made two early calls that kept the program on schedule. New Spark work went straight to IOMETE, so the Hadoop footprint stopped growing well before the retirement date. And before any code moved, they met each application team to record what it ran (Spark, HDFS, Hive, a scheduler, Power BI over Hive), what could be retired, and the capacity it would need on IOMETE. Some teams used little beyond Spark, so for them the move was mostly a runtime change.

From there, the work followed six steps.

### 1. Inventory and Triage

Every pipeline, table and report was listed with an owner and a target date, then marked to move, rebuild or retire.

### 2. Starting with Spark, Adding the Lakehouse Later

Not every workload has to become a full lakehouse on day one. Teams that only needed a new runtime moved their Spark jobs first and kept writing files to object storage. Teams ready for tables went straight to Iceberg. Both ran on the same platform, so a team could start simple and adopt the lakehouse later without moving again.

### 3. Moving the Tables

Hive tables were rebuilt as Iceberg tables on object storage, each with an owner, a priority and a completion date. The data moved with Spark jobs that ran on the existing Hadoop cluster: each job read a Hive table from HDFS and wrote it as an Iceberg table to IOMETE's object storage.

### 4. Converting Jobs Through Templates

Common job patterns became a few standard templates, each built on one base Docker image. Per-job code and configuration went to object storage instead of into the image.

### 5. Cutting Over Streaming Jobs

Each streaming job moved in four steps, so it picked up exactly where the Hadoop job stopped:

1. Deploy the IOMETE job, but don't start it.
2. Stop the Hadoop job.
3. Copy its checkpoints from HDFS to object storage.
4. Start the IOMETE job and validate the output.

### 6. Retiring Hadoop

Once its jobs had moved, the Hadoop clusters were switched off and every server in them was decommissioned.

## Results

The business unit tracked the program object by object on one dashboard. These are its figures after the Hadoop platform was retired.

<Img src="/img/blog/2026-12-25-hadoop-to-lakehouse-fortune-50-modernization/pipelines-off-hadoop-burn-up.png" alt="Line chart of cumulative pipelines moved off Hadoop or retired, by planned completion date. It climbs from under 10 six months before the Hadoop retirement date to more than 150 about a month before it" maxWidth="800px" centered borderless />

| Workload | In scope | Outcome |
| -- | -- | -- |
| Data pipelines (DAGs) | 150+ | About 135 live on IOMETE, the rest retired |
| Hive tables | 700+ | Nearly all rebuilt as Iceberg tables |
| Datasets | About 30 | Nearly all in production on the lakehouse |
| Power BI reports | 400+ | More than half retired, the rest moved to the lakehouse |

Most pipelines landed in the final wave, and actual progress tracked the plan week by week. The last pipeline finished about a month before the retirement date.

For scale: across all of the company's workloads on IOMETE, not only those in this program, the platform runs about 145,000 production Spark jobs a day across 20 IOMETE installs, with more than 95,000 Iceberg tables, over 450 compute clusters and nearly 5,000 registered users.

## Challenges and How We Solved Them

None of these needed changes to business logic. Each would have stalled a team that hit it without warning.

### Output Staged on HDFS

Some jobs wrote their output to an HDFS temp directory, then copied it to S3. There is no HDFS on IOMETE, and Spark's default commit renames files, which on S3 is a slow copy and delete. A few Spark settings fixed it: the S3A magic committer writes each file straight to its final location on S3 and makes it visible only when the job commits, with no renames. Iceberg tables don't need this, since Iceberg commits through its own metadata; it matters for jobs that write plain files.

```properties
spark.hadoop.fs.s3a.committer.name=magic
spark.hadoop.fs.s3a.committer.magic.enabled=true
spark.sql.sources.commitProtocolClass=org.apache.spark.internal.io.cloud.PathOutputCommitProtocol
spark.sql.parquet.output.committer.class=org.apache.spark.internal.io.cloud.BindingParquetOutputCommitter
```

### Streaming Checkpoints on HDFS

Kafka streaming state lived on HDFS, and losing it means reprocessing or gaps. Each job got its own checkpoint path on object storage, and the four-step cutover above carried the existing checkpoints across.

### YARN Assumptions in Code

Jobs hard-coded `spark.master=yarn`, called YARN to kill themselves on errors, and set cores and memory in every job's config. We removed all three. A failing job now just exits its container, and sizing lives on the job definition, set per environment through CI/CD.

### Docker Image Sprawl

One image per job would have meant hundreds of images of about 1.5 GB each to build, scan and patch, and the team projected 400 to 500 GB of registry space for them. Instead, each job template got one base image, and each job's code and configuration went to object storage. A code change now ships without rebuilding an image, and the registry holds a handful of images, under 5 GB in total.

## Takeaways

- **Make the platform decisions first.** Storage layout, the catalog, how jobs are packaged and how they are deployed were settled before the first pipeline moved. Every team then followed the same path.
- **Fix shared problems once.** The committer, checkpoints, YARN code and images were each solved once, in the job templates, and every pipeline after that inherited the fix.
- **Let teams pick how far they go.** Starting with Spark alone meant no team had to rewrite pipelines to stay on schedule. Teams ready to rebuild their data as governed Iceberg tables, with a shared catalog and access policies, could do that from day one.
- **Retire before you move.** Report owners reviewed what they had and retired what their teams no longer needed: more than half of the Power BI reports. Everything still in use moved, and every retired report was one less to move and test.
- **Track it in the open.** A shared plan per pipeline, with a burn-up chart against the retirement date, showed everyone where the program stood each week.

## Planning Your Own Hadoop Modernization

1. **Take inventory.** List every pipeline, table, dataset and report, with an owner for each. Decide early, with each owner, what is no longer needed and can be retired.
2. **Decide how far each team goes first.** Moving Spark jobs alone is the fastest way off the cluster; the lakehouse can follow.
3. **Settle the platform choices before teams start.** Write them down as job templates so every team starts from the same place.
4. **Look for HDFS and YARN assumptions in code.** Staged output, checkpoints, `spark.master=yarn` and per-job sizing are the usual ones.
5. **Plan streaming cutovers job by job.** Carry checkpoints across so each job resumes exactly where it stopped.
6. **Move the data with Spark.** A Spark job on the existing Hadoop cluster can read Hive tables and write them as Iceberg tables on object storage, ready for IOMETE.

Modernizing off Hadoop sounds like a rewrite. In practice it was mostly a change of platform: the same Spark code, a clear plan, and shared decisions made once. That's how 150+ pipelines finished early.
