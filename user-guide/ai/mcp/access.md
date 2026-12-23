---
title: Giving Users MCP Access
description: Grant the MCP server Use permission on a domain role, see which roles have it, and find every MCP tool call in the audit table.
sidebar_label: MCP Access
sidebar_position: 1
last_update:
  date: 12/23/2026
  author: Nurlan Mammadov
---

import Img from '@site/src/components/Img';

The IOMETE MCP server lets AI assistants, such as Claude or Cursor, browse your catalogs and run SQL in a domain. A user can call its tools only in domains where one of their roles holds the **MCP server · Use** permission (`mcp/use`). This page shows a domain admin how to grant it, what a user can then reach, and where each tool call is recorded.

## Granting MCP Access

Users get no MCP access until you grant it, so start here. You need the **Members and roles · Manage** permission in the domain.

### Adding the Permission to a Role

1. Go to **Settings** > **Roles** and open the **Domain roles** tab.
2. Click **New role**, or open an existing role and click **Configure**.
3. Under **Integrations**, select **MCP server · Use**.
4. Click **Create** or **Save**.

<Img src="/img/user-guide/ai/mcp/access/role-create.png" alt="Create role form with the MCP server Use permission selected" maxWidth="700px" />

A new role starts with most permissions selected, **MCP server · Use** included. Clear the ones the role shouldn't have before you create it.

### Assigning the Role

1. Go to **Settings** > **Members** and open the user or group.
2. Open the **Roles** tab.
3. Click **Assign role** and pick the role.

<Img src="/img/user-guide/ai/mcp/access/assign-role.png" alt="Roles tab of a group with the Assign role button" maxWidth="700px" />

Every user in a group gets the group's roles. The permission applies only in the domain where you assign the role. To give MCP access in several domains, assign a role in each one. For more on roles, see [Roles](../../iam/roles.md).

## Roles That Already Have MCP Access

Knowing who already has access tells you whether you need to grant anything. Two roles hold **MCP server · Use** out of the box:

- **Account Admin** (`account-admin`): Holds it in every domain. Upgrading to 4.0 adds it to existing Account Admin roles.
- **Domain owners**: Always hold it in the domains they own.

The **Default Role**, which every domain member has, doesn't include it. Adding it there would let every member use the MCP server. To check a role, open it in **Settings** > **Roles** and look for **MCP server** on the **Capabilities** tab.

<Img src="/img/user-guide/ai/mcp/access/role-capabilities.png" alt="Capabilities tab of the Account Admin role showing MCP server Use" maxWidth="700px" />

## How Long a Grant Takes

A user may still be refused right after you save, so tell them to wait before retrying. A new grant takes up to 35 seconds to reach the MCP server. IOMETE caches permissions for up to 20 seconds, and the MCP server caches each user's identity for another 15. Removing the permission takes just as long to apply.

Until then, a call is refused with the `denied.permission` code and the message names the missing `mcp/use` permission. A user who was refused just before the grant may be refused once more; retrying after the wait works.

## What MCP Users Can See

`mcp/use` decides who may call the tools, not which data they reach. Every tool call runs as the signed-in user, with their own IOMETE token, so the MCP server can never see more than that user can.

- **Data security policies apply as in the SQL Editor.** Access, row filter and masking policies shape every query an assistant runs, the same way they shape the user's own queries.
- **Domain membership still applies.** A user reaches only the domains they belong to, and a call needs `mcp/use` in the domain it runs in.
- **Other permissions still apply.** Listing compute clusters or reading Spark job runs needs the same permissions as in the console.

To limit what an assistant can do, limit the user's data access. The MCP server adds its own checks on top, such as blocking statements that change data, but the user's permissions are the boundary.

## Auditing Tool Calls

Every tool call leaves one record, so you can answer who asked an assistant to do what, and when. Records go to the `platform_event_logs` system table, not to the **Event Logs** page in the admin console. Create the table first, as [System Tables](../../system-tables.md#platform_event_logs) describes; until it exists, records are dropped.

The MCP server writes a record for each call that has a signed-in user, whether it was allowed, refused or failed. One record holds:

| Column | What it holds |
| --- | --- |
| `user_id` | The IOMETE user ID of the caller, never their email. |
| `occurred_at` | When the call started, in UTC. |
| `service` | Always `iom-mcp-server`. |
| `action` | The tool, as `tool:<name>`, for example `tool:run_query`. |
| `success` | `true` only when the call was allowed. |
| `payload` | JSON with the details below. |

The main `payload` fields:

- `decision`: `allow`, `deny`, `error` or `cancelled`.
- `deny_code`: Why a call was refused, for example `denied.permission`.
- `domain_id` and `target`: The domain, and the catalog, namespace or table the call touched.
- `query_ids`: The IDs of the queries the call ran, which match the query history.
- `sql` and `error`: The SQL text and error, recorded only for refused or failed calls.
- `result_summary`: The rows and bytes an allowed call returned, and whether the result was cut. Row data is never recorded.
- `source`: The AI client's name and version, when the client sends them.
- `trace_id`: Links the record to the MCP server logs and to the error the assistant showed.

Run this query in the SQL Editor to list recent tool calls:

```sql
SELECT occurred_at, user_id, action, success,
       get_json_object(payload, '$.decision')  AS decision,
       get_json_object(payload, '$.deny_code') AS deny_code,
       get_json_object(payload, '$.target')    AS target
FROM (
  SELECT *, row_number() OVER (PARTITION BY __id__ ORDER BY __ts__) AS rn
  FROM spark_catalog.iomete_system_db.platform_event_logs
  WHERE service = 'iom-mcp-server'
    AND __ts__ >= current_timestamp() - INTERVAL 7 DAYS
)
WHERE rn = 1
ORDER BY occurred_at DESC;
```

The table can hold the same record twice, so the query keeps one row per `__id__`.

:::note Delivery
Records are sent in batches. If the event stream stays down for about half an hour, the MCP server drops the waiting records. It never blocks or fails a tool call because of auditing.
:::
