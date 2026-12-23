---
title: Managing AI Agents
description: See which IOMETE AI agents are ready, pick the Model Gateway model each agent uses, test it before you save, and keep agents working as connections change.
sidebar_label: Agents
sidebar_position: 3
last_update:
  date: 12/23/2026
  author: Nurlan Mammadov
---

import Img from '@site/src/components/Img';

An agent is an AI feature that does one job inside IOMETE, such as drafting a table description. Each agent sends its requests to one model on the Model Gateway, and an admin picks that model. This page walks through **Admin** → **Agents**, where you check which agents are ready and choose their models.

## Before You Begin

You need a few things in place before an agent can use a model:

- **The Model Gateway has at least one enabled model.** Agents can only use models on a Model Gateway connection. See [Connecting Model Providers](./model-providers.md) to add one.
- **You have an admin role with write access.** Any [admin role](../iam/admin-roles.md) except **Read-Only Admin** can pick a model for an agent. A Read-Only Admin can view the list but can't pick a model. The menu item is disabled with "You do not have permission to perform this action." A user with the **Use MCP server** permission in a domain can view the list too.
- **You belong to at least one domain.** The Model Gateway refuses users outside every domain. For them, each agent shows "The Model Gateway refused the caller.", and each model test fails.

To open the page, go to **Admin** and choose **Agents** under **AI** in the sidebar.

<Img src="/img/user-guide/ai/agents/sidebar-agents.png" alt="Admin sidebar with Agents under the AI group" maxWidth="240px" />

## Available Agents

Knowing what an agent does helps you pick a model that suits its work. IOMETE ships with one agent:

| Agent | ID | What it does | Where users run it |
| -- | -- | -- | -- |
| **Table metadata** | `table-metadata` | Suggests a description for a table and its columns, from the table's schema and its current descriptions | **Generate description** and **Generate descriptions** on a table's page in the [Data Catalog](../data-catalog/table-details.md) |

<Img src="/img/user-guide/ai/agents/generate-description.png" alt="Generate description button on a table's Documentation card" maxWidth="400px" />

The table metadata agent saves nothing. Users read its suggestions and save the ones they accept. It runs as the user who clicks the button, so they need the **Manage Data Catalog** and **Use MCP server** permissions in the domain.

Every agent run has limits. A run can make up to 20 model requests and 50 tool calls, use up to 200,000 tokens, and last up to 300 seconds. A run that reaches one of these limits stops.

## Viewing Agents

The agents list shows you at a glance whether each agent can run, and which model it uses.

- **Agent**: the agent's name, with its ID below.
- **Model**: the gateway model name the agent uses, with its connection below. **Not set** means nobody has picked a model yet.
- **Status**: **Enabled** when the agent's model is ready to serve. Otherwise **Not enabled**, with the reason below it.

<Img src="/img/user-guide/ai/agents/agents-list.png" alt="Agents list with the Model and Status columns" maxWidth="800px" />

A **Not enabled** agent shows one of these reasons:

| Reason | What it means | What to do |
| -- | -- | -- |
| Pick a model for this agent: the Model Gateway serves none under its alias. | The agent has no model, or its model or the model's connection is disabled. | [Pick a model](#picking-a-model-for-an-agent), or enable the model and its connection again. |
| The Model Gateway refused the caller. | The gateway refused your sign-in, for example because you belong to no domain. | Join a domain, then refresh the list. |
| The Model Gateway did not say whether this agent has a model. | The gateway didn't answer within 5 seconds, or it answered with an error. | Refresh the list. If it persists, check that the Model Gateway is running. |

Click the refresh button above the table to read the status again. If the console can't load the agents' models, it shows "Couldn't load the agents' models." above the table. The **Model** column then stays blank until you retry.

## Picking a Model for an Agent

An agent only works once it has a model, and you can switch models at any time without a redeploy.

1. In the agent's row, open the actions menu (**⋮**) and choose **Pick a model**. If the agent already has a model, the item is called **Change model**.

   <Img src="/img/user-guide/ai/agents/change-model-menu.png" alt="Agent actions menu with Change model" maxWidth="800px" />

2. Open the **Model** list and pick a model. The list holds every enabled model on every Model Gateway connection, by gateway model name, with its connection below. You can search by gateway model name, model ID, or connection. Under the field, **Now** shows the model the agent uses today.
3. Wait for the test. As soon as you pick a model, IOMETE sends it one request shaped like the agent's first request. When the model answers the way the agent needs, the dialog shows "passed the test".
4. Click **Save**.

<Img src="/img/user-guide/ai/agents/model-check-passed.png" alt="Change model dialog with a model that passed the test and the Save button" maxWidth="500px" />

**Save** stays disabled until the test finishes, and while the picked model is the one the agent already uses. Once you save, the console shows "Agent model updated". Every Model Gateway server picks up the new model within 30 seconds.

The test is a real request through the Model Gateway, so your provider bills it like any other request. Nothing is saved until you click **Save**.

If the list is empty, it shows "No enabled models. Enable a model on a Model Gateway connection first." Add or enable a model as described in [Adding Models](./model-providers.md#adding-models).

### When a Model Fails the Test

A failed test tells you the agent's requests to that model would likely fail too. The dialog shows "did not pass the test" with the reason, such as:

- The error message from the Model Gateway or the provider, for example a refused key or an unreachable endpoint.
- "The model did not answer with a call of the agent's output tool.": the model answered with plain text instead of the structured answer the agent needs.
- "The model did not answer within 60 s."

<Img src="/img/user-guide/ai/agents/model-check-failed.png" alt="Change model dialog with a failed test and the Save anyway button" maxWidth="500px" />

The **Save** button turns into **Save anyway**. You can still save the model, for example while you fix a connection, but the agent's runs may fail until the model passes.

## Copying an Agent's Model Details

The exact names help when you look up an agent's requests in the Model Gateway or share its setup with a colleague. Open the agent's actions menu (**⋮**) and point to **Copy**:

- **Copy ID**: the agent's ID, such as `table-metadata`.
- **Copy name**: the agent's display name.
- **Copy model**: the gateway model name the agent uses.
- **Copy alias**: the name the agent sends to the Model Gateway, `agent-{agent ID}`, such as `agent-table-metadata`.
- **Copy connection**: the connection that serves the model.

The model, alias, and connection items appear only when the agent has a model.

<Img src="/img/user-guide/ai/agents/copy-menu.png" alt="Copy submenu with Copy model, Copy alias, and Copy connection" maxWidth="320px" />

An agent never names a model itself. It always sends its alias, and the Model Gateway forwards each request to the model the alias points at. That's why a new model takes effect without a redeploy.

## Changing Models That Agents Use

The Model Gateway guards each agent's model, so you can't break an agent by accident while you edit a connection. On the connection's page and in its form, a model that agents use carries a **Used by** badge with their names.

<Img src="/img/user-guide/ai/agents/model-used-by.png" alt="Connection Models table with the Used by Table metadata badge" maxWidth="800px" />

IOMETE refuses these changes to a model that an agent uses:

- Removing the model from its connection.
- Changing the model's ID.
- Deleting the model from the provider's list on the **Models** tab.

The error names the agents and asks you to pick another model for them on the **Agents** page first. To delete a connection, you remove all of its models first, so the same rule protects it.

Disabling works differently. When you save a connection with the connection or an agent's model disabled, IOMETE asks you to confirm with **Disable Connection**. If you confirm, those agents stop working and show **Not enabled**. They work again once you enable the model and its connection, or pick another model for them.

:::info Reserved Connection Names
Connection names `agent` and names that start with `agent-` are reserved for agent aliases. See [Creating a Connection](./model-providers.md#creating-a-connection).
:::
