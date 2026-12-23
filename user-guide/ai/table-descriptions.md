---
title: Suggesting Table Descriptions with AI
description: Draft table and column descriptions with the IOMETE table metadata agent, then review, edit and save the ones you accept from the table's page.
sidebar_label: Table Descriptions
sidebar_position: 4
last_update:
  date: 12/24/2026
  author: Nurlan Mammadov
---

import Img from '@site/src/components/Img';

Good descriptions make a table easier to find and safer to query, but writing them for every column takes time. The **Table metadata** agent drafts them for you from the table's schema. You review each draft, edit it if needed, and save only the ones you accept. The agent never saves anything on its own.

You run the agent from a table's page in the [Data Catalog](../data-catalog/table-details.md):

- **Generate description** on the **Details** tab drafts the table's own description.
- **Generate descriptions** on the **Columns** tab drafts descriptions for many columns at once.
- **Generate description** in a column's actions menu (**⋮**) drafts one column.

{/* TODO: link "Table metadata" agent to ./agents.md once it is on main (PR #983). */}
{/* TODO: link to ./overview.md once it is on main (PR #991). */}

## Before You Begin

The buttons only work once an admin has set the agent up and you have the right permissions.

An admin must first:

1. **Turn on the AI features** for your IOMETE deployment, including agents.
2. **Pick a model for the agent** in **Admin** → **Agents**. Open the **Table metadata** row's actions menu (**⋮**), choose **Pick a model**, and save a model that passes the test.

{/* TODO(AI-1238): link "Turn on the AI features" to ./turn-on.md once it is on main (PR #986). */}
{/* TODO: link "Pick a model for the agent" to ./agents.md#picking-a-model-for-an-agent once it is on main (PR #983). */}

You need two [domain permissions](../iam/domain-authorization.md) in the table's domain:

| Permission | Why the agent needs it |
| -- | -- |
| **Manage Data Catalog** | Saving a description changes the table's metadata. |
| **Use MCP server** | The agent reads the table through the IOMETE MCP Server, as you. |

Without one of them, the buttons stay visible but disabled. Point to a button to see which permission is missing, such as "You need Use MCP server permission to draft with AI."

{/* TODO(AI-1239): link "Use MCP server" to ./mcp/access.md once it is on main (PR #984). */}

## What the Agent Reads

Knowing what leaves IOMETE helps you decide which tables to run the agent on. The agent reads the table through the MCP Server, as you, so it sees only tables you can see.

It sends the agent's model, and so the model's provider, only catalog metadata:

- The table's catalog, namespace, name, type, current description and tags.
- Each column's name, type, current description and tags.

It doesn't send row values, column statistics or table owners. An existing description longer than 1,000 characters is cut before it's sent.

The agent treats names, descriptions and tags as data to describe, never as instructions. Text planted in a description can change a draft's wording, which you read before saving, and nothing else.

Drafts are in English. A table description runs two to four sentences, and a column description one sentence.

## Drafting a Table Description

A table description tells other users what one row records and what the table is for.

1. Open the table and stay on the **Details** tab.
2. On the **Documentation** card, click **Generate description**. The editor opens and the agent starts drafting at once.

   <Img src="/img/user-guide/ai/table-descriptions/generate-description.png" alt="Generate description button on a table's empty Documentation card" maxWidth="400px" />

3. Watch the progress in the editor: first **Read the table schema**, then **Write the description**. Click **Stop** to end the run. Your text stays as it was.
4. Read the draft. Edit it in **Write**, or check how it renders in **Preview**.
5. Click **Save** to store it, or **Cancel** to throw it away.

<Img src="/img/user-guide/ai/table-descriptions/table-description-draft.png" alt="Documentation editor with an AI-drafted table description and the Save button" maxWidth="800px" />

If the table already has a description, click **Edit description** (the pencil) on the **Documentation** card. Then click the AI button in the editor toolbar, **Ask AI**. Once the editor holds a draft, the same button is called **Regenerate**.

A new draft replaces the editor's text. If you typed text of your own, the console asks you to confirm with **Replace** first, because that text is lost.

## Drafting Column Descriptions

The **Columns** tab drafts many column descriptions in one go, so you can document a wide table in one pass.

1. Open the table's **Columns** tab and click **Generate descriptions**.

   <Img src="/img/user-guide/ai/table-descriptions/columns-generate-descriptions.png" alt="Generate descriptions button above the Columns table" maxWidth="800px" />

2. Choose which columns to describe:
   - **Only columns without a description**: the default. Existing descriptions stay as they are.
   - **All columns**: existing descriptions are redrafted too.
   - **Choose columns**: tick the exact columns. **Without description** ticks every empty one, and **Select all** ticks them all.

   <Img src="/img/user-guide/ai/table-descriptions/column-scope.png" alt="Generate column descriptions dialog with the three column choices" maxWidth="600px" />

3. Click **Generate _N_ descriptions**. The dialog shows the run's steps and how many batches of columns are done. Click **Stop** to end the run, then **Start again** to resume.
4. Review the drafts. Each row shows the column's name and type next to its draft, in a text box you can edit.
5. Tick the drafts you want to keep, then click **Save _N_ descriptions**.

<Img src="/img/user-guide/ai/table-descriptions/column-review.png" alt="Drafted column descriptions ready to review, with checkboxes and the Save 4 descriptions button" maxWidth="600px" />

Drafts for empty columns start ticked. Drafts for columns that already have a description start unticked, so you replace an existing description only when you tick it.

A run drafts up to 200 columns. For more, the dialog splits the columns into runs of 200 and sends them one after another.

### Regenerating Drafts

A draft you don't like can be drafted again without starting over.

- Click the AI button in a row's text box to redraft that row alone.
- Click **Regenerate all** above the rows, or tick some rows and click **Regenerate _N_ selected**.

If a row holds text you edited, the console asks you to confirm before a new draft replaces it.

### Drafting One Column

To draft a single column, open its actions menu (**⋮**) on the **Columns** tab and choose **Generate description**. The **Edit description** dialog opens and drafts at once. Review the draft as you would a table description, then click **Save**.

## When a Draft Fails

Most failures leave your text untouched and offer a way to try again.

| Message | What it means | What to do |
| -- | -- | -- |
| AI suggestions aren't set up on this installation. Ask an admin to turn on the AI Kit. | Agents aren't turned on for this deployment. | Ask an admin to turn on the AI features. |
| Pick a model for this agent: the Model Gateway serves none under its alias. | The agent has no model, or its model or connection is disabled. | Ask an admin to pick a model in **Admin** → **Agents**. |
| Couldn't draft this one. | The model gave no usable draft for that column. | Click **Retry** in the row. |
| Not drafted. | The run stopped or ran out of model requests before this column. | Click **Generate _N_ more**. |
| The table's schema is too large for the agent to read in full, so it never saw this column. | The table has more columns than the agent can read. | Write the description by hand with **Edit description**. |
| Nothing was saved. | The catalog refused the save, with the reason after this text. | Fix what the reason says, then save again. |
| The save may not have gone through. Save again to make sure. | The save's answer was lost. | Click **Save _N_ descriptions** again. |

A run lasts up to 5 minutes. For other problems with the AI features, see the AI troubleshooting guide.

{/* TODO(AI-1246): link "the AI troubleshooting guide" to ./troubleshooting.md once it is on main (PR #989). */}

## Using the Agent from an AI Assistant

You can also run the same agent from an AI assistant connected to the IOMETE MCP Server, such as Claude or Cursor. The `suggest_table_descriptions` tool drafts a table description and column descriptions and saves nothing. You review its suggestions and save the ones you want on the table's page in the console.

The tool appears in your assistant's tool list only while the table metadata agent has a model. It takes the table's `catalog`, `namespace` and `table`, and these options:

| Argument | What it does |
| -- | -- |
| `table_description` | Drafts the table's own description. On by default. |
| `columns` | Drafts `all` columns, only `undescribed` ones, or `none`. |
| `names` | Drafts the named columns, up to 200. Use it instead of `columns`. |
| `use_samples` | Also sends sample values to the model. Off by default. |
| `compute_cluster` | The compute cluster that reads the sample rows, with `use_samples`. |

### Keeping Sample Values out of Descriptions

With `use_samples` on, the agent reads 20 sample rows on a running compute cluster. It sends up to 20 distinct values per column, each cut at 100 characters. This helps the model describe what a column holds, but the values reach the model's provider.

The agent then checks every draft for a quoted sample value, so none ends up in the catalog. It counts text of 4 or more characters and runs of 6 or more digits, such as card or phone numbers. A draft that quotes one is asked for again. If the new draft still quotes a value, the agent drops it:

- A column is listed in `not_described` with a reason that names no value.
- The table description comes back empty, with `table_description_withheld` set to true.

If the agent can't read samples, for example because no compute cluster is running, it describes the table from the catalog alone. The reason is in `samples_unavailable`.

{/* TODO: link to ./mcp/tools.md once it is on main (PR #985). */}
{/* TODO(AI-1240): link connecting an assistant to ./mcp/connect.md once it is on main (PR #987). */}
