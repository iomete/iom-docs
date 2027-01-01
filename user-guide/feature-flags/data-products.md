---
title: Data Products Feature Flag
description: What the dataProducts feature flag controls, its prerequisites and impact area, and what to check before enabling or disabling it.
sidebar_label: Data Products
last_update:
  date: 12/28/2026
  author: Valid Akhundov
---

Lets private domains share selected table columns with each other as live views in the `data_products` catalog. See [Data Products](../data-products.md) for the full feature.

The flag shares nothing on its own. Data leaves a domain only after one of its owners grants access and the receiving domain's owners pick readers.

|              |                                            |
| ------------ | ------------------------------------------ |
| **Flag key** | `dataProducts`                             |
| **Type**     | Beta                                       |
| **Scope**    | Global only — no per-domain override       |
| **Default**  | Enabled where private domains are on       |

## Prerequisites

### Minimum Compatible Version

IOMETE `4.2.0`. Compute clusters and jobs that read data products should run Spark `4.2.1-v2` or later.

### Deployment Setup Changes

[Private domains](/deployment/on-prem/install#private-domains) must be on, with the settings they require. Otherwise the flag is off and can't be turned on.

No catalog named `data_products` can exist, now or in the past. If your install ever had one, data products can't be created.

### Services to Restart

None.

## Impact Area

- **Domain console**: the **Data Products** page, for owners of private domains.
- **Admin Portal**: the **Data Products** page.
- **SQL**: the `data_products` catalog, for readers of a shared product.
- **API**: `/api/v1/domains/{domain}/data-products` and `/api/v1/admin/data-products`.

## Rollback Considerations

Disabling the flag is safe. Nothing is deleted.

- Readers' SQL queries stop within about a minute. Code on the consumer's compute can keep reading source tables for up to an hour, and can keep using JDBC and external source credentials. To close access fully, restart the consumer's compute clusters and jobs, and change those credentials. See [After Access Ends](../data-products.md#after-access-ends).
- The **Data Products** pages are hidden and the APIs answer `404`. Owners and admins can't revoke access while the flag is off.
- When you enable the flag again, products, views and readers come back. Access that hasn't reached its end date is active again. Restart compute clusters and jobs that started while the flag was off, so they can read products.

Turning private domains off has the same effect.

## References

- [Data Products](../data-products.md)
- [Managing Feature Flags](./managing-feature-flags.md)

---

See [Feature Flags](./overview.md) for other flags.
