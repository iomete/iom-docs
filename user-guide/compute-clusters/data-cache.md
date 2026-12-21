---
title: Data Cache
description: Keep the Iceberg table data a compute cluster reads on its executors' local disks, so repeated queries skip object storage. Covers requirements, setup, sizing, and limits.
sidebar_label: Data Cache
last_update:
  date: 12/21/2026
  author: Vugar Abdulaliyev
---

A compute cluster that serves dashboards or interactive queries reads the same table files over and over. Without a cache, each of those reads goes back to object storage, and on slow storage that network time can make up most of the query. The data cache keeps a copy of the files a cluster reads on its executors' local disks, so the next query that needs them reads from disk instead. It speeds up clusters that stay running and read the same tables again and again.

:::info Beta
The data cache is in beta. An admin first turns on the [Data Cache feature flag](../feature-flags/data-cache.md). Until then, the **Data cache** field doesn't appear on the cluster form.
:::

## How the Data Cache Works

You turn the cache on by picking a volume for it, the **cache volume**. A [volume](../volumes.md) is a storage definition an admin creates once, such as an On Demand PVC with a **Max size** of 10 GiB. From it, every executor gets a disk of its own, its **cache disk**. The cache disk holds only cached data. Shuffle and spill data stay on the executor's other volume.

The cache works because each file always goes to the same executor. IOMETE maps every file of a table to one executor and sends the reading of that file there, query after query. So the executor that cached a file is the one that reads it the next time.

Take a cluster named `analytics` with two executors and a 10 GiB cache volume:

1. **First query.** A dashboard queries `sales.orders`. `executor-1` reads the files mapped to it from object storage. As it reads, it keeps a copy on its cache disk, in 1 MiB pieces called blocks.
2. **Second query.** The dashboard refreshes and reads the same files. They're mapped to `executor-1` again, so it finds the blocks on its cache disk and doesn't touch object storage. `executor-2` does the same with its own files.

```
First query:   executor-1 ──miss──► object storage ──► copy kept on executor-1's cache disk
Second query:  executor-1 ──hit───► cache disk          (no read from object storage)
```

The gain grows with how slow your object storage is and how much of each query's data is already cached.

What the cache holds:

- **Iceberg tables only.** It caches the data files of Iceberg tables, plus their delete files, which record deleted rows. Other reads, such as plain Parquet or CSV paths and JDBC catalogs, go to their source as before. Table metadata isn't cached on disk.
- **Always current.** Iceberg never changes a data file after writing it, so a cached copy always matches object storage. New data arrives in new files, which the next query reads from object storage and then caches.
- **Shared by every session.** All connections to the cluster share one cache, whether they come from the SQL Editor, a JDBC or ODBC driver, Arrow Flight, or Spark Connect.
- **Works with query acceleration.** Query acceleration, the cluster option that runs Spark SQL through the Comet native engine, reads through a cache of its own on the same disk. The data cache works with query acceleration on or off.

## When to Use the Data Cache

The cache pays off when the same data is read many times while the cluster's executors stay up. Good fits:

- Clusters behind BI dashboards, scheduled reports, or interactive analysis that query the same tables repeatedly.
- Object storage that is slow or far from the cluster, where reading files takes most of the query time.

It helps less, or not at all, in these cases:

- Queries that read each file once, such as one-off full scans or ETL that reads only new data on every run.
- Clusters whose executors often scale down to zero. A cache disappears with its executor, so the next query starts cold. See [Cache Behavior and Limits](#cache-behavior-and-limits).
- Spark jobs. The data cache is a compute cluster setting, and Spark jobs don't use it.

## Requirements

| Requirement  | Details                                                                                                                                                         |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Feature flag | An admin enables the `dataCache` flag. See [Data Cache Feature Flag](../feature-flags/data-cache.md).                                                          |
| Spark image  | Spark `4.2.1-v2` or newer. Spark 3.5 images can't use the cache. A cluster with no image set uses the platform's default Spark image, which must meet this too. |
| Cache volume | An [On Demand PVC](../volumes.md#on-demand-pvc) or [EmptyDir](../volumes.md#emptydir) volume with a **Max size** of at least 2 GiB.                              |

The cache's size comes from the volume's **Max size**, so a volume without one isn't accepted. Other volume types are refused for these reasons:

- **TMPFS** keeps its contents in memory. A full cache would hold its whole size in the executor's memory.
- **Host Path** and **NFS** can't give each executor a separate cache disk of a fixed size.

## Turning On the Data Cache

The data cache is part of a cluster's configuration. You can turn it on when you create a cluster, or later on a stopped cluster through **Configure**.

1. Make sure a volume meets the [requirements](#requirements). Admins create volumes as described in [Volumes](../volumes.md#create-volume).
2. Open the cluster form. Click **New Compute Cluster** on the **Compute** page, or **Configure** on a stopped cluster.
3. On the **General** tab, find the **Data cache** field in the **Executors** card. On a single-node cluster, it's in the **Node** card, because the driver runs every task there.
4. Pick the volume. The list shows only volumes that meet the requirements, plus **Disabled**.
5. On the **Docker settings** tab, check that the image is Spark `4.2.1-v2` or newer.
6. Save the cluster. An existing cluster may show **Restart required**, and the cache takes effect at its next start.

{/* 📸 SCREENSHOT NEEDED: Cluster form, General tab, Executors card with the Data cache field open, listing Disabled and two volumes. Save as /img/user-guide/compute-clusters/data-cache-field.png (+ -dark.png) */}

After you save, the cluster's **Details** tab shows the cache volume in the **Data cache** row.

You don't need any Spark settings for the cache. At each start, IOMETE sets where the cache lives, how large it is, and which executor reads each file, all from the cache volume. These replace any cache settings in the cluster's Spark configuration, so the cache always matches its disk.

### Turning Off the Data Cache

Configure the stopped cluster, set **Data cache** to **Disabled**, save, and start the cluster. Only the cached copies are lost. Your tables in object storage aren't affected.

## Sizing the Cache

Each executor's cache disk is as large as the cache volume's **Max size**. The cache never fills the whole disk: it keeps 10% of the disk or 1 GiB free, whichever is larger. That free space leaves room for blocks being written and for filesystem overhead. When the cache is full, it drops the blocks least likely to be read again to make room for new ones.

| Cache volume Max size | Cache per executor | Cache with 4 executors running |
| --------------------- | ------------------ | ------------------------------ |
| 2 GiB                 | 1 GiB              | 4 GiB                          |
| 10 GiB                | 9 GiB              | 36 GiB                         |
| 50 GiB                | 45 GiB             | 180 GiB                        |
| 200 GiB               | 180 GiB            | 720 GiB                        |

The 2 GiB row shows the 1 GiB minimum at work: 10% of 2 GiB is less than 1 GiB, so the cache keeps 1 GiB free.

Each file belongs to one executor, so the executors split the data between them instead of each holding a full copy. With four executors and a 50 GiB cache volume, the cluster can cache up to 180 GiB of different data. Size the volume so the cache across your usual number of executors covers the data your frequent queries read. That's often much less than whole tables.

The cache disk comes on top of the executor's other volume:

- **On Demand PVC**: each executor gets one more persistent volume claim (PVC) of the volume's size. These claims count toward the namespace's storage and PVC quota. Four executors with a 50 GiB cache volume add four claims and 200 GiB. See [Namespace Quotas](../namespace-quotas.md).
- **EmptyDir**: the cache disk lives on the node's local disk, shared with everything else on the node. Turn on **Scheduler reserved** in the volume's settings, described under [EmptyDir](../volumes.md#emptydir). Kubernetes then places executors only on nodes with enough free disk for the cache.

## Cache Behavior and Limits

Knowing when the cache is empty, and when a read skips it, explains most of what you see in query times.

- **Starts empty, ends with its executor.** Each executor starts with an empty cache, and the cache goes away when the executor stops. Restarting the cluster, auto scaling removing an executor, or losing a spot instance all send those files back to object storage. To keep caches warm between bursts of queries, set **Min executor count** above 0 or turn off auto scaling.
- **Executors joining and leaving.** When an executor joins or leaves, only some files move to a different executor. Those files are read from object storage once more and cached in their new place. The rest stay where they're cached.
- **A busy executor gets skipped.** If the executor that holds a file stays busy longer than Spark's locality wait, 3 seconds by default, another executor runs the task. That executor reads the file from object storage.
- **Small files can land elsewhere.** Iceberg groups small files into one task, and the grouping changes with the query filter. So another executor sometimes reads a small file, fetching it from object storage and possibly caching a second copy.
- **First reads fetch whole blocks.** The cache stores data in 1 MiB blocks. A query that reads only a small part of a file still fetches the whole block the first time. So a selective query's first run can read more from object storage than it would without the cache.
- **Query acceleration keeps its own copy.** Query acceleration keeps its cache on the same disk, separate from Spark's. If some sessions run with query acceleration and others without, the same data can be cached twice. The free space the cache keeps applies to both caches together.
- **Access doesn't change.** Access rules are checked when IOMETE plans a query, before any file is read. The cache only speeds up reads that were already allowed, so it never shows anyone data they couldn't query before. Cached data sits on the executor's disk, as shuffle files do.

## Troubleshooting

When IOMETE refuses a cache setting, its message says why. Most messages appear on the cluster form, on the field you need to change.

- **The Data cache field is missing, or "The data cache isn't available on this platform yet"**: the Data Cache feature flag is off. Ask an admin to [enable it](../feature-flags/data-cache.md).
- **"The data cache needs Spark 4.2.1-v2 or newer"**: the cluster's image is too old. Pick a Spark `4.2.1-v2` or newer image on the **Docker settings** tab, or set **Data cache** to **Disabled**.
- **"Data cache volume '...'" followed by a reason**: the volume doesn't meet the [requirements](#requirements). The reason says which one: the volume doesn't exist, has no size limit, is smaller than 2 GiB, is TMPFS, or isn't an On Demand PVC or EmptyDir volume. Pick a volume that meets the requirements.
- **"Compute can't start: data cache volume '...'"**: IOMETE checks the cache volume again at every start, and someone deleted or changed it after you saved the cluster. Configure the cluster and pick another volume, or **Disabled**.
- **"This volume can no longer hold the data cache"**: the saved cache volume no longer meets the requirements. Pick another volume, or **Disabled**.
- **Saving fails on quota**: with an On Demand PVC cache volume, each executor's cache claim counts toward the namespace's storage quota. Pick a smaller volume, lower **Max executor count**, or ask an admin to raise the quota.

## Related Resources

- [Creating a Cluster](./creating-clusters.md): the cluster form, including the **Data cache** field.
- [Managing Clusters](./managing-clusters.md): configuring, starting, and restarting a cluster.
- [Volumes](../volumes.md): volume types and how to create them.
- [Data Cache Feature Flag](../feature-flags/data-cache.md): turning the feature on for the platform.
