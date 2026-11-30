---
title: Members and Owners in a Private Domain
description: How private domain owners manage the domain's owners, members, groups and service accounts.
sidebar_label: Members and Owners
last_update:
  date: 11/30/2026
  author: Maksym Kryvchun
---

In a [private domain](./overview.md), the owners decide who is in the domain. Platform admins can't add or remove anyone. Everyone else in the domain sees these settings, but only owners can change them.

## Managing Owners

Owners are listed in the **Domain Owners** row under **Settings → General Info**.

- **Assign owner**: make another user an owner.
- The **×** on an owner's name removes them as an owner.
- **Transfer ownership**: hand your ownership to another user. You can't undo this on your own.
- **Stop Being an Owner**: leave the owners. The last owner can't leave, because a domain needs at least one.

Owners are always users, never groups.

## Adding Members and Groups

Go to **Settings → Members**.

1. Click **Add** and choose **Add user** or **Add group**.
2. Pick the user or group and save.

To remove someone, open the row menu and click **Remove Member** or **Remove Group**.

A private domain can take in global groups, but never a group that belongs to another domain.

## Creating the Domain's Own Groups

Owners can create groups that belong only to this domain.

1. Go to **Settings → Members** and click **New group**.
2. Name the group. Group names are unique across the whole platform.
3. Open the group and click **Assign users** to add the domain's owners and members.

A domain group holds only the domain's owners and members, and can't contain a global group. To delete it, click **Delete Group**.

## Service Accounts

A service account becomes the domain's own once it is added as a member. From then on:

- only the domain's owners manage it,
- it can't join another domain or a global group.

The **Service accounts** tab lists the accounts you own or can run as.

## What Members See

When members pick users or groups, for example in a role or a policy, they see only the domain's owners, members, its own groups and the global groups it took in. People outside the domain don't see it in their domain list.
