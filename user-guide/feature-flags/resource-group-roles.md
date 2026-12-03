---
title: Resource Group Roles Feature Flag
description: What the resourceGroupRoles feature flag controls, its prerequisites and impact area, and what to check before enabling or disabling it.
sidebar_label: Resource Group Roles
last_update:
  date: 12/03/2026
  author: Sourabh Jajoria
---

Lets administrators give people access to a resource group through [roles](../iam/roles.md), and lets domain owners choose the namespaces of each resource group. With the flag on, a resource group's namespaces decide where its resources may run, and per-user namespace access no longer applies.

|              |                                      |
| ------------ | ------------------------------------ |
| **Flag key** | `resourceGroupRoles`                 |
| **Scope**    | Global only — no per-domain override |
| **Default**  | Disabled                             |

## Prerequisites

### Minimum Compatible Version

IOMETE `4.1.0` or later. On `4.0.2`, the flag turns on an earlier version of this feature, where namespaces are set on domain roles, and the rest of this page doesn't apply.

### Deployment Setup Changes

None. No additional Helm values, infrastructure, or configuration are needed to turn this flag on or off.

### Services to Restart

None. A change reaches all services within a couple of minutes, without a restart.

## Impact Area

### Resource group access

Enabling the flag unlocks role-based access on resource groups: an administrator can grant a person a role on a group, and that role decides what they can see and use among the group's resources. Role-based access is added to the permissions the group already grants.

### Creating resources

The create permission on a resource group, given directly or through a role, lets people create a compute, Spark job, Jupyter container or event stream in that group. The domain role's create permission keeps working too.

### Namespace deployment

Domain owners choose the namespaces of each resource group. `*` means every namespace of the domain.

- A resource created in a resource group goes only to one of that group's namespaces, whether the group's or the domain role's create permission allowed it. Moving it to another namespace also needs one of the group's namespaces.
- Per-user namespace access no longer applies. Two exceptions keep needing it: a create that names no resource group (possible only through the API), and the V1 compute and Spark job API endpoints.
- A Spark job's run-as user, when it isn't the person creating or editing the job, must be able to deploy a Spark job to the namespace through their own resource groups.
- The create forms ask for the resource group first and then list only that group's namespaces.

### Stored data

Role assignments on resource groups and the namespaces of each group are stored, and only take effect while the flag is on. Roles themselves stay manageable without the flag.

## Rollout Considerations

**Set the namespaces of every existing resource group before enabling.** Resource groups that existed before the flag have no namespaces. Until a domain owner sets them, nobody can create a resource in such a group or move a resource in it to another namespace, domain owners included. A domain created while the flag is on gets a default resource group with every namespace.

Enabling the flag also removes access in four ways:

- People who could deploy only because they had access to a namespace now need the create permission on a resource group that has that namespace.
- People who create through the domain role can deploy only to the namespaces of the resource group they pick.
- Namespaces listed on a domain role, set up on `4.0.2`, no longer give deploy access. Add those namespaces to resource groups instead.
- A Spark job's run-as user, when it isn't the person creating or editing the job, needs the create permission on a resource group that has the job's namespace. A service account that only had access to the namespace can no longer be the run-as user: creating the job, or changing its run-as user or namespace, fails with `403`.

Users see the change within a couple of minutes.

## Rollback Considerations

**Breaking, not safe.** While the flag is off, anyone whose access to a resource group comes only from a role loses it. Creating a compute, Spark job, Jupyter container or event stream goes back to the domain role alone, a resource group's namespaces no longer limit where resources run, and per-user namespace access applies again.

Nothing is deleted. Role assignments and resource group namespaces are kept, and apply again when the flag is turned back on.

Before disabling, confirm no user or group depends only on a role for access, and tell affected users first.

## References

- [Roles](../iam/roles.md)
- [Resource bundles](../iam/ras/ras.md)
