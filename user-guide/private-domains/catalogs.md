---
title: Catalogs in a Private Domain
description: How private domain owners create the domain's own Spark catalogs, connect external catalogs, choose the default catalog and index them in the Data Catalog.
sidebar_label: Catalogs
last_update:
  date: 11/30/2026
  author: Maksym Kryvchun
---

A [private domain](./overview.md) has its own Spark catalogs. Only the domain's owners create and change them, and platform admins don't see them. Catalog names are unique across the whole platform, and a domain's catalog can't be shared with any other domain.

The domain can also use global catalogs that a platform admin shares with it. Those stay under the admin's global policies.

## Creating a Catalog

1. Go to **Settings → Spark Catalogs** and click **Create Spark catalog**.
2. Choose a type:

| Type | Use it for |
|---|---|
| **Managed REST Catalog** | An Iceberg catalog that IOMETE runs for the domain. |
| **External Iceberg REST** | An Iceberg REST catalog you already run elsewhere. |
| **JDBC Catalog** | A database you query through JDBC. Takes the JDBC URL, driver, user and password, with no additional properties. |

3. Fill in the form and click **Test connection**. For an external catalog, pick one of the domain's running computes to test from first.
4. Save.

### Connecting an External Iceberg REST Catalog

- The catalog address must start with `http://` or `https://`.
- Sign in with either an **Access token**, sent as a bearer token, or OAuth2 client credentials. For OAuth2, add `credential`, `scope` and `oauth2-server-uri` under **Additional properties**. Use one or the other, not both.
- Set **Access delegation** to **Vended credentials** or **Remote signing** to let the catalog give out access to its own storage. That way a catalog whose storage is in another region, or on another IOMETE install, can be read without storage keys of its own.

IOMETE doesn't run table maintenance on external catalogs.

## Choosing the Default Catalog

`spark_catalog` is the domain's default until an owner picks another one.

1. In **Settings → Spark Catalogs**, open the catalog's row menu.
2. Click **Set as default catalog** and confirm.

A JDBC catalog can't be the default, and the default catalog can't be deleted. Restart running computes and streaming jobs to pick up a new default.

## Indexing the Catalogs in the Data Catalog

The domain's catalogs don't show up in the Data Catalog until the Catalog Sync job runs inside the domain.

1. Deploy the Catalog Sync marketplace job (`5.2.1` or later) in the domain.
2. Run it as an owner, or as a domain service account that the domain's policies let read every catalog.

The job indexes only the domain's own catalogs. A catalog or database it can't read is skipped, not removed from the Data Catalog.
