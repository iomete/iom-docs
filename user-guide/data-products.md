---
title: Data Products
description: Share selected table columns between private domains as live views. Covers creating and sharing a data product, choosing who reads it, querying it, revoking access, and the limits of the beta.
sidebar_label: Data Products (Beta)
last_update:
  date: 12/28/2026
  author: Valid Akhundov
---

import Img from '@site/src/components/Img';

A data product lets one private domain share selected table columns with another. The data isn't copied: the receiving domain queries live views in the `data_products` catalog.

:::info Beta
Data products are in beta, from release `4.2.0`. They are on by default where [private domains](/deployment/on-prem/install#private-domains) are on. An admin can turn them off with the [Data Products feature flag](./feature-flags/data-products.md).
:::

## How Sharing Works

1. An owner of the **provider** domain creates a data product. Each of its views shares chosen columns of one table.
2. The provider's owner grants access to a **consumer** domain. This alone lets no one query the product.
3. An owner of the consumer domain picks the **readers**, the users and groups who can query it.
4. Readers query `data_products.<product>.<view>` from their own domain's Spark compute clusters and jobs.

| Who | Can |
| --- | --- |
| Provider domain owners | Create products and views. Grant, change and revoke a domain's access. |
| Consumer domain owners | See products shared with their domain, with views and columns. Pick the readers. |
| Readers | Query the products they were picked for. |
| [Data Security and Audit Managers](./iam/admin-roles.md) | List every product and the domains it is shared with. Revoke access. |
| [Read-Only Admins](./iam/admin-roles.md) | See the same list, but can't revoke access. |

:::warning
A view hides columns from SQL queries only. Code on the consumer's compute can still read the full source tables. Before you share, read [What a View Doesn't Protect](#what-a-view-doesnt-protect).
:::

## Sharing Data From Your Domain

You need to be an owner of a private domain. In the domain's menu, open **Governance → Data Products**. The **Products** tab lists the products your domain shares.

### Creating a Data Product

1. Click **New data product**.
2. On the **General** tab, enter a **Name** and an optional **Description**. The name can contain only lowercase letters, numbers and underscores. It must be unique across IOMETE, and you can't change it later.
3. Under **Views**, click **New view**. Enter a **View name**, then pick the **Catalog**, **Database**, **Table** and columns to share. Every column is selected at first, so clear the ones you don't want to share. Add at least one view.
4. On the **Access** tab, you can click **Add domain** to share the product right away. You can also do this later.
5. On the **Review & Create** tab, check the details and click **Create**.

<Img src="/img/user-guide/data-products/create-general.png" alt="General tab of the Create data product page, with a name, a description and one view that shares three columns" />

The view form lists the table's columns, so you can clear the ones to leave out of the view:

<Img src="/img/user-guide/data-products/create-view.png" alt="Add view form with a catalog, database and table selected, and three of five columns picked to share" maxWidth="600px" />

A view has these rules:

- It reads a table, not another view.
- The table is in a catalog your domain owns. You can't share data from a global catalog, or from a product another domain shared with you.
- You need `SELECT` access to every column you share.
- Column masks and row filters on the source table don't apply inside the view. Readers see the real values of every shared column, in every row, so leave out columns you mask.

To change a view's table or columns later, open the product and choose **Configure** from the view's menu on the **Views** tab. The view keeps its name.

### Granting Access to a Domain

1. Open the product and go to the **Shared with** tab.
2. Click **Grant access** and select a **Domain**. Only other private domains are listed.
3. Optionally, set an **End date**. Access runs to the end of that day. Without one, access doesn't end on its own.
4. Optionally, enter a **Reason**, such as an agreement ID or an `https` link.

<Img src="/img/user-guide/data-products/grant-access.png" alt="Grant access form with a domain, an optional end date and an optional reason" maxWidth="600px" />

Access starts at once. The consumer domain's owners still have to [pick the readers](#choosing-who-can-read-a-product).

The tab shows each domain's access as **Active** or **Expired**. To change or clear the end date or the reason, choose **Configure** from the domain's menu. A new end date also renews expired access, and the readers picked before get it back. Compute clusters and jobs that started while access was expired need a [restart](#querying-a-product) first.

### Revoking Access

On the **Shared with** tab, choose **Revoke access** from the domain's menu. Queries stop working within about a minute. Code on the consumer's compute can keep access for longer. See [After Access Ends](#after-access-ends).

Revoking also removes the domain's readers. If you grant access again, its owners have to pick them again.

### Fixing a Broken View

A view shows as **Broken**, with the reason, when the catalog it reads was deleted or moved to another domain. Choose **Configure** and pick another table, or delete the view.

Other changes to the source also break a view, but it isn't marked **Broken**. If you drop or rename the table or a shared column, consumers' queries fail. After such a change, choose **Configure** and pick the table and columns again.

<Img src="/img/user-guide/data-products/product-views.png" alt="Views tab of a data product, listing three views, one of them marked Broken because its catalog is gone" />

### Deleting a Data Product

1. [Revoke access](#revoking-access) for every domain whose access is **Active**.
2. Delete the product's views on the **Views** tab.
3. Choose **Delete** from the product's menu and type its name to confirm.

The source tables aren't affected.

## Using Data Shared With Your Domain

Owners of the consumer domain open **Governance → Data Products** and go to the **Shared with this domain** tab. It lists each product with the domain that shares it, the end date and the status. Open a product to see its views, columns and column types. The views are hidden once access expires.

<Img src="/img/user-guide/data-products/shared-with-this-domain.png" alt="Shared with this domain tab, listing one Active and one Expired product with the domain that shares each" />

### Choosing Who Can Read a Product

1. Choose **Manage readers** from the product's menu.
2. Select a user or group under **Add a user or group**.

<Img src="/img/user-guide/data-products/manage-readers.png" alt="Readers form of a shared product, with one group and one user added" maxWidth="600px" />

Readers can query every view in the product. No one reads a product by default, domain owners included. To query it yourself, add yourself.

Someone who leaves the domain can no longer query the product. They stay on the list, marked **Left the domain**, until you remove them. Remove them soon: while they are listed, they still count as a picked reader, so [code on your domain's compute](#what-a-view-doesnt-protect) can still reach the product's source tables.

### Querying a Product

Compute clusters and jobs get access to a product's source catalogs when they start. Restart the ones that started before any of these:

- The product was shared, or its first reader was picked.
- Expired access was renewed.
- A view was added or changed to read a table in a catalog the product didn't use before.
- The [Data Products feature flag](./feature-flags/data-products.md) was turned back on.

```sql
SELECT * FROM data_products.<product>.<view>;
```

Readers also see the product under `data_products` in the SQL Editor's [Database Explorer](./sql-editor/database-explorer.md).

Use Spark `4.2.1-v2` or later. Reading a product may fail on Spark 3.5 images. Event streams and engines other than Spark can't read data products.

## Overseeing Data Products as an Admin

In the Admin Portal, open **Data Governance → Data Products** to see every product, its provider domain and the domains it is shared with. Open a product to see each domain's end date and status.

<Img src="/img/user-guide/data-products/admin-product.png" alt="A data product opened in the Admin Portal, showing the two domains it is shared with, their end dates and status" maxWidth="600px" />

To end a domain's access, choose **Revoke access** from its menu. This works like a revoke by the provider and is recorded in the audit log. It needs the **Data Security and Audit Manager** role. Admins can't see a product's data, views or readers here.

## What a View Doesn't Protect

In this release, a view limits what people see through SQL. It doesn't limit code that runs on the consumer domain's compute clusters and jobs, such as UDFs, JARs, notebooks and job code. Once the consumer domain has picked at least one reader, that code can:

- Read every row and column of the source tables, including columns the view leaves out.
- Read a product without its author being picked as a reader.
- Use the credentials of a JDBC or external source catalog, such as a password, token or storage key, to reach that source directly. This covers everything the credentials can reach, including tables you didn't share. Unless the credentials are read-only, the code can also change or delete the source's data.

Share a product only with domains you trust with the full source tables. For a JDBC or external source, that means everything its credentials can reach, not only the tables you share.

To limit the exposure, copy the data to share into its own table in an IOMETE-managed catalog and build the view on that. If you must share from a JDBC or external source, use read-only credentials that can reach only the shared tables.

### After Access Ends

When access is revoked or expires, or the feature flag is turned off, SQL queries stop within about a minute. Code can keep access for longer:

- It can keep reading source tables for up to an hour.
- It can keep using the credentials of a JDBC or external source. Restarting the consumer's compute clusters and jobs removes the credentials from them, but a copy that code saved works until you change the credentials.

To close access fully, change the credentials of the JDBC and external sources the product reads. Ending access doesn't remove data the consumer already copied.
