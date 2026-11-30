---
title: Private Domains
description: What a private domain is, what owners and platform admins can each do in one, and how to turn private domains on.
sidebar_label: Overview
last_update:
  date: 11/30/2026
  author: Maksym Kryvchun
---

A private domain is a domain that only its own owners manage. Its members, groups, catalogs, data security policies and data stay inside the domain. Platform admins create it and give it capacity, but they can't see or change what is inside.

Use a private domain when a team must keep its data and access rules to itself, for example a business unit with its own compliance requirements.

Private domains first shipped in IOMETE `4.0.3`. From `4.1.0`, you turn them on with a Helm value.

## Who Does What

| Task | Platform admin | Domain owner |
|---|---|---|
| Create the domain and name its first owners | Yes | No |
| Change the domain's name, description and color | Yes | No |
| Assign namespaces to the domain | Yes | No |
| Share a global catalog with the domain | Yes | No |
| Delete the domain (once it has no computes, jobs, Jupyter containers or event streams) | Yes | No |
| Add and remove owners | No | Yes |
| Add and remove members, groups and service accounts | No | Yes |
| Create the domain's catalogs and pick its default catalog | No | Yes |
| Write data security policies for the domain's catalogs | No | Yes |
| See the domain's catalogs, policies, queries, access tokens and table maintenance settings | No | Yes |

Admins see the domain's users read-only, but not its groups. An admin role gives no access inside a private domain. To work in one, an admin has to be added as a member by its owners.

Members get what the domain's roles give them, the same as in any other domain.

## Turning On Private Domains

Private domains are off by default. Turn them on in the data plane Helm values:

```yaml
features:
  privateDomains:
    enabled: true
```

While this is on, every new domain an admin creates is private. A domain is private or not from the moment it is created, and that can't be changed later. Existing domains stay as they are.

If you turn it off again, no new private domains can be created, but existing ones keep working.

### Upgrading From 4.0.3

If your install used private domains on `4.0.3`, set `features.privateDomains.enabled: true` when you upgrade. Without it, new private domains can no longer be created. Existing private domains keep working either way.

## Good to Know

- A namespace serves one private domain only.
- Catalog and group names are unique across the whole platform, not only within the domain.
- Private domains don't share catalogs with each other.
- A user who belongs to a private domain signs in as before, but admins can't reset their password.
- Data lineage isn't available in private domains.
- Data access audit records stay visible to platform admins.
- If a private domain loses all its owners, contact IOMETE support to restore one.

## Next Steps

- [Members and Owners](./members-and-owners.md)
- [Catalogs](./catalogs.md)
- [Data Security](./data-security.md)
