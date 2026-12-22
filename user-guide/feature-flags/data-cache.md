---
title: Data Cache Feature Flag
description: What the dataCache feature flag controls, its prerequisites and impact area, and what to check before enabling or disabling it.
sidebar_label: Data Cache
last_update:
  date: 12/21/2026
  author: Vugar Abdulaliyev
---

Lets compute clusters keep the Iceberg table data they read on a volume of their own on each executor, so repeated queries read less from object storage. See [Data Cache](../compute-clusters/data-cache.md) for the full feature.

Enabling the flag changes nothing on its own. It makes the **Data cache** setting available, and the cache stays off for every cluster until someone picks a cache volume for it.

|              |                                      |
| ------------ | ------------------------------------ |
| **Flag key** | `dataCache`                          |
| **Type**     | Beta                                 |
| **Scope**    | Global only — no per-domain override |
| **Default**  | Disabled                             |

## Prerequisites

### Minimum Compatible Version

{/* SOURCE GAP: the first IOMETE release that ships the dataCache flag. It isn't in 4.1.0. Fill in before publishing. */}

Compute clusters that use the cache must run Spark image `4.2.1-v2` or later. IOMETE refuses to turn the cache on for a cluster on an older image.

### Deployment Setup Changes

None. No Helm values or infrastructure changes are needed to turn this flag on or off. To use the cache, a cluster needs an On Demand PVC or EmptyDir volume with a **Max size** of at least 2 GiB. See [Requirements](../compute-clusters/data-cache.md#requirements).

### Services to Restart

None. The flag takes effect within about a minute. Compute clusters pick up the change at their next start.

## Impact Area

### Cluster Form and Details

The **Data cache** field on the compute cluster form, and the **Data cache** row on the cluster's **Details** tab, appear only while the flag is enabled.

### Compute API

The `dataCache` field on compute create, update, and response, in API v1 and v2. While the flag is disabled, create and update refuse to turn the cache on.

### Cluster Volumes and Quota

At each start, a cluster with the cache on mounts a cache disk on every executor, or on the driver of a single-node cluster. On Demand PVC cache disks count toward the namespace's storage quota.

## Rollout Considerations

1. Move the clusters that will use the cache to Spark `4.2.1-v2` or later.
2. Have an admin create a volume for the cache, as described in [Volumes](../volumes.md#create-volume).
3. Enable the `dataCache` flag.
4. Turn the cache on per cluster. It takes effect at each cluster's next start.

No data migration is needed to enable the flag.

## Rollback Considerations

Disabling the flag is safe.

- While the flag is disabled, create and update refuse to turn the cache on.
- Each cluster starts without the cache from its next start. Running clusters keep it until then.
- Each cluster keeps its saved cache setting, which applies again when the flag is enabled.
- Only cached copies are lost, never table data.

## References

- [Data Cache](../compute-clusters/data-cache.md)
- [Volumes](../volumes.md)
- [Managing Feature Flags](./managing-feature-flags.md)

---

See [Feature Flags](./overview.md) for other flags.
