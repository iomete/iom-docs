---
title: Data Security in a Private Domain
description: How private domain owners write access, masking, row filter and tag policies for the domain's catalogs, tag data and check a member's access.
sidebar_label: Data Security
last_update:
  date: 11/30/2026
  author: Maksym Kryvchun
---

In a [private domain](./overview.md), the owners write the data security policies for the domain's catalogs. Global policies, including global tag masks, don't apply to those catalogs.

Global catalogs that an admin shares with the domain, and `spark_catalog`, stay under the admin's global policies.

## Writing Policies

Go to **Settings → Data Security**. Only the domain's owners see this page.

| Tab | Policy |
|---|---|
| **Access** | [Access policy](../data-security/access-policy.mdx) |
| **Masking** | [Data masking](../data-security/data-masking.mdx) |
| **Row Level Filter** | [Row level filter](../data-security/row-level-filter.mdx) |
| **Tag Access** | [Tag-based access policy](../data-security/tag-based-access-policy.mdx) |
| **Tag Masking** | [Tag-based data masking](../data-security/tag-based-data-masking.mdx) |

The policies work as described on the linked pages, with these differences:

- A policy names the domain's own catalogs exactly. Database exclusions and empty database lists aren't allowed.
- A policy can name only the domain's owners, members, its own groups and the global groups it took in. `public`, roles and `{USER}` aren't accepted.
- Tag policies show **Not enforced yet** until the domain has a catalog of its own.

## Tagging Data

Domain members tag the domain's columns in the Data Catalog. In a private domain, a tag change applies right away with no admin review, so **Auto-approve this request** is always ticked. Admins still create the classification tags themselves.

## Checking a Member's Access

Owners can check what a member can do on the domain's catalogs.

1. Go to **Settings → Data Security** and click **Check access**.
2. Pick a member, a catalog and a database, and optionally a table.
3. Click **Check**.

The result names only the domain's own policies. See [Check Access](../data-security/check-access.md) for how to read it.

Platform admins can't check access on a private domain's catalogs.
