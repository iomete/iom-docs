---
title: MCP Tools and Prompt Reference
description: Every tool and prompt the IOMETE MCP server offers, with each tool's arguments, results and the row, paging and statement limits.
sidebar_label: MCP Tools
sidebar_position: 3
last_update:
  date: 12/23/2026
  author: Nurlan Mammadov
---

The IOMETE MCP server gives an AI assistant, such as Claude or Cursor, a fixed set of tools for browsing your catalogs and running SQL. You see these tools only through your assistant, so this page lists what each one does, what it takes and what it returns.

The server offers 17 tools in four groups, plus one prompt. Each call runs as the signed-in user, with that user's data access. A user can call the tools only in domains where one of their roles grants MCP access.
{/* TODO(AI-1239): link "grants MCP access" to ./access.md once it is on main (PR #984). */}

## Discovery Tools

Your assistant uses these tools first, to learn who you are and where its queries can run. Their results supply the `domain` and `compute_cluster` values that the other tools take.

| Tool | What it does | Main arguments | Returns |
| --- | --- | --- | --- |
| `server_info` | Checks that the server answers. Needs no sign-in. | None | Server name, version and whether the call was signed in |
| `whoami` | Shows the signed-in user | None | User ID, username, email, full name and accessible domains |
| `list_domains` | Lists the domains you can reach | None | Your domains and the domain resolved for this call |
| `list_compute_clusters` | Lists a domain's compute clusters | `domain` | The clusters with their IDs and the cluster resolved for this call |

### Choosing the Domain and Compute Cluster

The server keeps no state between calls, so each call names its own domain and compute cluster. Most tools take an optional `domain` argument. Tools that run SQL also take `compute_cluster`. Both accept an ID or a name.

When you leave an argument out, the server resolves it on its own:

- **Domain:** if you can reach exactly one domain, the server uses it. Otherwise the call asks you to choose one.
- **Compute cluster:** only clusters with the status `ACTIVE` count. If the domain has exactly one, the server uses it. Otherwise the call asks you to choose, and lists the active clusters.

A value you pass that doesn't match fails the call. The server never falls back to another domain or cluster.

Each response names what it used in `resolved_domain` and, for SQL tools, `resolved_compute_cluster`. The tool descriptions tell your assistant to always pass both and to check these fields. On a mismatch it retries with the right value and tells you.

## Data Catalog Tools

These tools let your assistant find tables by browsing or searching, instead of guessing names. Every tool here takes `domain`.

| Tool | What it does | Main arguments | Returns |
| --- | --- | --- | --- |
| `list_catalogs` | Lists a domain's catalogs | None | Catalog names |
| `list_namespaces` | Lists the namespaces in a catalog, sorted by name | `catalog`, `limit` (default 100, at most 1,000), `cursor`, `force_refresh` | One page of namespaces |
| `list_tables` | Lists the tables and views in a namespace, sorted by name | `catalog`, `namespace`, `limit` (default 100, at most 1,000), `cursor`, `force_refresh` | One page of tables and views |
| `search_tables` | Searches the data catalog index by keyword | `query`, `catalog`, `namespace`, `limit` (default 10, at most 100), `cursor` | One page of matching tables |
| `describe_table` | Reads a table's entry in the data catalog | `catalog`, `namespace`, `table` | Schema, columns, tags, owners and column statistics, plus the live partition spec and table properties |

`search_tables` matches words in the full table name, the description and the column names. Its index and the schema that `describe_table` returns are as fresh as the last catalog sync. A table created since then can be missing from both. Your assistant then confirms it with `list_tables` and can still query it directly.

`list_namespaces` and `list_tables` return `error.not_found` when the catalog or namespace doesn't exist, not an empty list.

## SQL Tools

These tools run, inspect and cancel SQL statements on a compute cluster. Every tool here takes `domain`. The tools that submit SQL also take `compute_cluster`.

| Tool | What it does | Main arguments | Returns |
| --- | --- | --- | --- |
| `run_query` | Runs one SQL statement | `sql`, `namespace`, `inline_row_limit` (default 100), `compute_cluster` | The query ID, its status and the first rows |
| `get_query_status` | Looks up a query by ID | `query_id` | The query's status and how many rows IOMETE stored |
| `get_query_result` | Reads the stored rows of a completed query | `query_id`, `limit` (default 100), `cursor` | One page of rows |
| `cancel_query` | Cancels a running query | `query_id`, `confirmed_cancellation_hash` | Whether IOMETE accepted the cancel, with a message |
| `explain_query` | Runs `EXPLAIN FORMATTED` without running the statement | `sql`, `namespace`, `compute_cluster` | The plan text and the statement's risk level |

### Read-Only Statements

`run_query` accepts read-only statements only: `SELECT`, `SHOW`, `DESCRIBE`, `EXPLAIN` and `VALUES`, including a `WITH` that ends in one of them. Any other statement is denied with `denied.statement_policy`. Your assistant tells you rather than retrying.

Each call also takes exactly one statement. `USE` is denied too, so name tables in full as `catalog.namespace.table`. You can also pass `namespace` as `catalog.namespace`, such as `spark_catalog.default`.

`cancel_query` asks for your approval first. The first call returns `denied.confirmation_required` with a hash. Your assistant shows you the request and resends the hash only after you approve.

## Profiling Tools

These tools give your assistant a cheap, bounded look at a table's data before it writes a query. All three take `domain`. `execute_column_profile` takes no `compute_cluster`: it reuses the cluster the plan recorded, which must still be active.

| Tool | What it does | Main arguments | Returns |
| --- | --- | --- | --- |
| `sample_table` | Reads a few rows with a generated `SELECT * ... LIMIT` | `catalog`, `namespace`, `table`, `row_limit` (default 100), `compute_cluster` | Up to `row_limit` rows |
| `plan_column_profile` | Plans a profile of chosen columns. Runs nothing. | `catalog`, `namespace`, `table`, `columns`, `sample_limit` (common values per column, at most 50), `compute_cluster` | The exact profile SQL, its risk level and a `profile_plan_hash` |
| `execute_column_profile` | Runs a plan from `plan_column_profile` | `profile_plan`, `confirmed_profile_plan_hash`, `resume_query_ids` | Evidence for each column |

The evidence depends on the column type:

- **Numbers, dates and timestamps:** row count, null count, minimum and maximum.
- **Other columns:** the most common values (20 by default, up to 50) with their counts, and up to 10 example values.

The server checks the plan again before it runs it. A changed plan, or one that no longer matches the table, is denied. A plan is HIGH risk when the table is a view, its size is unknown, or it holds over 1 million rows or 10 GB. More than five columns, or more than 20 common values, also make it HIGH risk. A HIGH-risk plan needs your approval first, the same way `cancel_query` does.

A long profile can return `resumable: true`. Your assistant then calls again with the same plan and the returned `resume_query_ids` until `profile_complete` is true.

## Tools That Need an Agent

Some tools run an IOMETE AI agent, so they work only while an admin has picked a model for that agent. Today there is one.
{/* TODO: link "picked a model for that agent" to ../agents.md once the Agents guide is on main (PR #983). */}

| Tool | Agent | What it does | Main arguments | Returns |
| --- | --- | --- | --- | --- |
| `suggest_table_descriptions` | Table metadata (`table-metadata`) | Drafts descriptions for a table and its columns | `catalog`, `namespace`, `table`, `table_description`, `columns` (`all`, `undescribed` or `none`) or `names`, `use_samples`, `compute_cluster` | A suggested table description, suggested column descriptions and the columns it didn't describe, with a reason |

The tool appears in your assistant's tool list only when both of these hold:

- Your IOMETE deployment has the AI features turned on.
- The table metadata agent has a model, so it is ready for you to use.

After an admin picks or removes the model, the tool list catches up within about 15 seconds.

The tool sends the table's catalog metadata to the agent's model. With `use_samples` set to true, it also sends sample rows, read on a compute cluster. A call can run for up to 5 minutes. It saves nothing: you review the suggestions and save the ones you want on the table's page in the console.

## Row Caps and Paging

The MCP server is for exploring data and shaping queries, not for exporting it. Every result is bounded, so your assistant pages through anything larger.

By default, a result holds at most 100 rows, 200 columns and 1 MiB. Your IOMETE admin can change these caps. A larger request is denied with a message giving the cap. When a result goes over the size cap, the server drops rows until it fits and says what it cut.

A `SELECT` without its own `LIMIT` stores only one row more than `inline_row_limit`. To page past the first rows, end the statement with `LIMIT n`, up to 10,000. Then read the stored rows with `get_query_result`, whose first page repeats the rows `run_query` already returned.

The listing, search and result tools page the same way:

1. Call the tool without `cursor`.
2. If the response has `pagination.next_cursor`, pass it as `cursor` to get the next page.
3. Stop when `next_cursor` is missing. A short or empty page doesn't mean the list has ended.

If `pagination.items_changed` is true, the list changed while you paged. `list_namespaces` and `list_tables` repeat nothing but miss items added behind the cursor. `search_tables` can repeat or miss a hit.

Each user also has a rate limit on each SQL-running tool, 5 calls a second with bursts of 10 by default. A call over the limit is denied with `denied.rate_limit`.

## The Discover-Then-Query Prompt

The server ships one prompt, `discover-then-query`, which teaches an assistant to explore before it queries. Use it when you start a session on data your assistant hasn't seen, or when its queries guess at table or column names.

Most assistants list it with their other prompts or slash commands. It tells the assistant to:

1. Call `whoami` and `list_domains`, then pass `domain` on every call.
2. Call `list_compute_clusters`, then pass `compute_cluster` the same way.
3. Find tables with `list_catalogs`, `list_namespaces` and `list_tables`, or with `search_tables`.
4. Learn the data cheaply with `describe_table`, `sample_table` and a column profile.
5. Check the query with `explain_query` before running it.
6. Run it with `run_query`, with a `LIMIT` and fully qualified table names.
7. On `denied.statement_policy`, tell you the statement isn't allowed, or fix an empty or multi-statement call and retry.
8. On `denied.confirmation_required`, show you the plan and resend the hash only after you approve.
9. On `error.not_found` from the catalog, check `list_tables` before deciding the table doesn't exist.
