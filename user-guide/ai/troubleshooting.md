---
title: AI Troubleshooting and Limits
description: Fix common errors from the IOMETE MCP Server and Model Gateway, and see the row caps, read-only rules and other limits that apply.
sidebar_label: Troubleshooting
last_update:
  date: 12/23/2026
  author: Nurlan Mammadov
---

When an AI assistant reports an error from IOMETE, you can look it up here. Each table lists what you see, why it happens, and how to fix it. The page also states what the AI tools can and can't do. It covers IOMETE 4.1.0.

Error texts differ slightly between AI clients, because each client words the server's answer its own way. Match on the meaning, not the exact wording.

{/* TODO: link to the MCP access page (ai/mcp/access, PR #984), the MCP connect page (ai/mcp/connect, AI-1240), the MCP tools reference (ai/mcp/tools, PR #985) and Turning On AI Features (ai/turn-on, PR #986) once they merge. */}

## What the AI Tools Can and Cannot Do

Knowing the boundaries up front saves you from chasing errors that are working as designed. The MCP Server works as the signed-in user, so it can reach only what that user can reach in the IOMETE console.

In 4.1.0, the MCP Server can:

- List domains, compute clusters, catalogs, namespaces and tables, and search tables.
- Describe a table and read sample rows.
- Run read-only SQL, check a query's status, page through its stored result, and cancel it.
- Explain a query and profile columns.

It can't:

- Create, change or delete a Spark job, compute cluster, data security policy, role or user.
- Run SQL that writes data or changes a table, unless an administrator turns that on. See [Read-Only SQL Rejections](#read-only-sql-rejections).
- Export a full table. Results are capped, because the MCP Server is for exploring data and shaping queries.
- Start a stopped compute cluster.

Data access rules still apply. If a policy hides a column or row from you in the SQL Editor, it's hidden from your AI assistant too.

## Sign-In and Permission Errors

Most first-time problems come from access, not from the AI client. Every MCP tool call needs the **Use MCP** permission (service `mcp`, action `use`) in the domain it works in. Domain owners hold it automatically.

| What you see | Why it happens | How to fix it |
| -- | -- | -- |
| Sign-in ends with a message that you don't hold the Use MCP permission in any domain. | No role you or your groups hold grants Use MCP in any domain. | Ask an administrator to add Use MCP to one of your roles, then sign in again. |
| A tool call says you don't hold the Use MCP permission in this domain. | You hold Use MCP in other domains, but not in the one the call uses. | Ask for Use MCP in that domain, or name a domain where you hold it. |
| You were granted Use MCP, but calls are still refused. | Permission changes take up to 35 seconds to reach the MCP Server. | Wait a minute, then retry. |
| Calls say your credential is expired or revoked. | Your sign-in expired, or the personal access token was deleted. | Disconnect and reconnect the server in your AI client. If you use a personal access token, create a new one. |
| Sign-in fails with a message that the request expired. | More than 5 minutes passed between starting and finishing sign-in. | Start the sign-in again. |
| The client reports that its client ID is not found. | The MCP Server removes a client registration after 90 days without use, or after 7 days if it never signed in. | Remove the server from your AI client and add it again, so the client registers anew. |
| A call says IOMETE denied access and names a permission or admin role. | IOMETE's own access control refused the action, for example on a table you can't read. | Ask an administrator for the named permission. |

## Row Caps and Paging

Results are capped so an AI assistant gets enough data to reason about without pulling a whole table into its context. These are the 4.1.0 defaults. An administrator can change them under `services.mcpServer.limits` in the data plane values file.

| Limit | Default | What happens at the limit |
| -- | -- | -- |
| Rows per call | 100 | A larger row count is refused, with a hint to retry at 100. Applies to running a query, sampling a table and reading a result page. |
| Stored rows per query | 10,000 | IOMETE stores at most 10,000 rows of a result. You can page through only stored rows. |
| Response size | 1 MiB | Lists and rows are cut to fit, and the result is marked as truncated. |
| Columns per result | 200 | Columns past the 200th are dropped, and the result is marked as truncated. |
| Inline wait | 30 seconds | A query still running after 30 seconds returns its query ID instead of rows. |

To page past the first rows, keep these rules in mind:

- **Add your own `LIMIT`.** A `SELECT` without a `LIMIT` stores only one row more than the rows returned inline. End the query with `LIMIT n`, up to 10,000, to page further.
- **Use the cursor.** Each result page carries a cursor for the next one. The assistant passes it back to read the next page.
- **SQL Editor V2 backend.** When a query runs on the V2 backend, only its first 100 stored rows can be read. Narrow the query with `WHERE`, or sort it and add `LIMIT 100`.
- **Slow queries.** When you get a query ID instead of rows, the assistant checks the query's status and reads the result once it completes.

If a single row is larger than the response size, it's skipped. Select fewer or narrower columns.

## Read-Only SQL Rejections

By default the MCP Server runs only statements that read data, so an assistant can't change your tables by mistake. It accepts `SELECT`, `WITH`, `SHOW`, `DESCRIBE`, `DESC`, `VALUES` and `EXPLAIN`.

| What you see | Why it happens | How to fix it |
| -- | -- | -- |
| The tool says it accepts only read statements. | The statement writes data or changes a table, such as `INSERT`, `UPDATE`, `DROP` or `CREATE`. | Run it in the SQL Editor instead. |
| The tool refuses multiple statements. | The SQL holds more than one statement. | Send one statement per call. |
| The tool says the SQL is empty. | The SQL is blank or holds only comments. | Send a statement. |
| A `USE` statement is refused. | Switching namespaces with `USE` isn't allowed. | Pass the namespace as the tool's `namespace` argument instead. |

An administrator can allow writing statements with `services.mcpServer.statementPolicy`. With `high_risk_only`, a high-risk statement runs only after the assistant shows you its plan and you approve. Leave the default `select_only` unless your team has a clear need.

## Domain and Compute Cluster Selection

Each SQL call runs in one domain and on one compute cluster, and the MCP Server never guesses between several. If you can reach exactly one domain or one active compute cluster, it's picked for you. Otherwise the assistant must name one.

| What you see | Why it happens | How to fix it |
| -- | -- | -- |
| The tool asks you to choose a domain or a compute cluster. | You can reach more than one, and the call didn't name one. | Tell the assistant which one to use, by name or ID. |
| A compute cluster can't be used because it isn't active. The message lists the active ones. | Only a compute cluster with the `ACTIVE` status can run queries. A stopped or starting one is refused. | Start the compute cluster in the console and wait until it's active, or pick one from the list. |
| No active compute cluster is found. | None of the compute clusters you can reach is running. | Start one in the console, or ask an administrator for access to a running one. |
| Several domains or compute clusters have that name. | The name matches more than one. | Use the ID instead. The assistant can list IDs for you. |
| The domain or compute cluster isn't accessible. | You aren't a member of that domain, or you lack access to that compute cluster. | Ask a domain owner or administrator for access. |

Calls that run queries are also rate limited: 5 calls per second per user and tool, with bursts of up to 10. If you see a rate limit message, the assistant should slow down and retry.

## Model Gateway Errors

:::info Not Available in 4.1.0 Customer Builds
The Model Gateway console pages are turned off in 4.1.0 release builds. This section applies once they're available in your release.
:::

When an agent or application calls a model through the Model Gateway, the gateway answers errors with a code you can match on. Each response also carries a request ID header, `x-iomete-request-id`, to share with your administrator.

{/* TODO: link to Model Providers (ai/model-providers, PR #982) once it merges. */}

| Code | What it means | How to fix it |
| -- | -- | -- |
| `budget_exceeded` | The provider connection used its daily, weekly or monthly budget. The message says when the period ends. | Wait for the next period, or ask an administrator to raise the budget. |
| `rate_limited` | The gateway is at capacity. | Retry after the delay the response suggests. |
| `upstream_error` | The provider refused the stored credential, couldn't be reached, or didn't answer in time. | Ask an administrator to test the connection and check its key. |
| `unknown_endpoint` | No model of that name exists on the gateway. | Check the model name against the models your administrator added. |
| `invalid_token` | The gateway couldn't validate your token. | Sign in again, or use a fresh token. |
| `domain_access_denied` | Your user belongs to no domain. | Ask an administrator to add you to a domain. |

Budget periods follow UTC calendar days, weeks starting Monday, and months. Spend is read with a delay of a few seconds, so a few requests can finish after a budget is reached. When a request sets no output limit and the provider needs one, the gateway sends a limit of 4,096 tokens.

{/* TODO: when agent tools ship in the MCP Server (after 4.1.0), add a row for "suggest_table_descriptions is missing": the tool is listed only while its agent has a model. Agents change no job, compute cluster, policy or role; the table metadata agent writes nothing and returns drafts only. */}
