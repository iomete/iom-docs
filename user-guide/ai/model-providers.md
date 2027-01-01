---
title: Connecting Model Providers
description: Connect OpenAI, Anthropic, Google Cloud, and Azure to the IOMETE Model Gateway, then add models, set budgets, and test each connection.
sidebar_label: Model Providers
sidebar_position: 2
last_update:
  date: 12/23/2026
  author: Nurlan Mammadov
---

import Img from '@site/src/components/Img';

The Model Gateway is the single endpoint IOMETE's AI features call to reach a large language model. Before any of them can answer, an admin connects at least one model provider and picks the models it serves. This page walks through that setup in **Admin** → **Model Gateway**.

{/* TODO(AI-591): link "turn on the Model Gateway" to the enable page once it exists, e.g. [turn on the Model Gateway](./enable-model-gateway.md). */}

The **Model Gateway** page has three tabs, and setup touches each of them in this order:

1. **Provider keys**: the secret that lets IOMETE call the provider. You save it once, and IOMETE never shows the value again.
2. **Connections**: one provider account. It names the provider, points at a provider key, and holds the provider's settings, such as a Google Cloud project or an Azure resource. A connection can also carry a spend budget.
3. **Models**: the model IDs listed for each provider. You add models from this list to a connection, and the connection serves them.

<Img src="/img/user-guide/ai/model-providers/gateway-overview.png" alt="Model Gateway page with the Connections, Models, and Provider keys tabs" maxWidth="800px" />

Every model on a connection gets a gateway model name, `{connection name}-{model ID}`. The model ID is lowercased, and any run of characters other than letters and digits becomes a single hyphen. For example, the model `gemini-2.5-pro` on the connection `gcp-prod` is served as `gcp-prod-gemini-2-5-pro`. That's the name IOMETE's AI features and other callers use.

Enabled models are available across the whole IOMETE deployment. Any user who belongs to a domain can call them. They aren't scoped to one domain.

## Before You Begin

- **The Model Gateway is turned on** for your deployment.
- **You have an admin role with write access.** Any [admin role](../iam/admin-roles.md) except **Read-Only Admin** can add and change connections. A Read-Only Admin can view them, but buttons such as **Configure** and **New model** stay disabled.
- **You have an account with a supported provider** and a key that can call its models:

| Provider in the console | Service | Key you need |
| -- | -- | -- |
| **OpenAI** | OpenAI API | An OpenAI API key |
| **Anthropic** | Anthropic API | An Anthropic API key scoped to a workspace |
| **Google Cloud** | Google Cloud Vertex AI | A service account key file (JSON) |
| **Azure** | Azure OpenAI and Microsoft Foundry | The key of your Azure resource |

## Storing a Provider Key

You store each provider's secret once, and every connection that needs it refers to it by name. Keys live in IOMETE's admin secret store, which is cluster-wide. They aren't domain secrets, and they aren't read from Vault. The gateway reads the value each time it calls the provider.

<Img src="/img/user-guide/ai/model-providers/provider-keys-new.png" alt="Provider keys tab with the New provider key button" maxWidth="800px" />

1. Go to **Admin** → **Model Gateway** and open the **Provider keys** tab.
2. Click **New provider key**.
3. Fill in the **Create provider key** form:
   - **Name**: a name for the key, such as `openai-prod-key`. Use lowercase letters, digits, and dashes, starting with a letter or digit, up to 63 characters. Names must be unique.
   - **Value**: the secret itself.
     - **OpenAI, Anthropic, and Azure**: paste the API key.
     - **Google Cloud**: paste the full contents of the service account's JSON key file, braces included.
4. Click **Create**.

<Img src="/img/user-guide/ai/model-providers/provider-key-create.png" alt="Create provider key form with the Create button" maxWidth="500px" />

The **Provider keys** list shows each key's **Name**, and its **Value** is always masked. To change a key's value, create a new key, point the connection at it, and then delete the old one. You can't edit a key in place.

:::warning Deleting a Key in Use
IOMETE doesn't check whether a connection still uses a key before you delete it. Every connection that uses a deleted key stops working. Point those connections at another key first.
:::

## Creating a Connection

A connection turns a stored key into models your users can call. You create one for each provider account you want IOMETE to use.

<Img src="/img/user-guide/ai/model-providers/connections-new.png" alt="Connections tab with the New connection button" maxWidth="800px" />

1. Open the **Connections** tab and click **New connection**.
2. Under **Provider**, choose **OpenAI**, **Anthropic**, **Google Cloud**, or **Azure**. A provider can't be changed after the connection is saved.
3. Enter a **Name**, such as `openai-prod`. Use lowercase letters, digits, and dashes. It becomes the first part of every gateway model name on this connection, and it can't be changed after you save.

   :::info Reserved Names
   `create`, `agent`, and names that start with `agent-` are reserved.
   :::

4. Under **Authentication**, pick the provider key from the **API key** list (**Service account key** for Google Cloud). The list shows only keys that already exist, so create the key first on the **Provider keys** tab. If you added one a moment ago, click **Refresh keys**.
5. Fill in the provider's own settings. See [Provider Settings](#provider-settings).
6. Add the models this connection serves. See [Adding Models](#adding-models).
7. Set a budget, or switch **Limit spend** off. See [Setting a Budget](#setting-a-budget).
8. Click **Test connection** to try every enabled model. See [Testing a Connection](#testing-a-connection).
9. Click **Create**.

<Img src="/img/user-guide/ai/model-providers/connection-create.png" alt="Create connection page with the provider picker, Name, and Authentication section" maxWidth="800px" />

The switch in the page header controls whether the connection is **Enabled**. A disabled connection refuses requests to every model on it, so you can save a connection and turn it on later.

When you save, IOMETE checks that the key exists and is in the right format. For Google Cloud that means a valid service account key file, and for the others a key that isn't empty. It doesn't check that the provider accepts the key. A revoked key or a project the key can't use fails at the first request, so run **Test connection** before you save.

### Testing a Connection

**Test connection** sends each enabled model one short prompt, using the settings currently on the form, whether you've saved them or not. Nothing is stored, and a test doesn't count toward the budget.

The button stays disabled until the form has a name, a provider key, the provider's required fields, and at least one enabled model. When the test ends, the footer shows the result:

- **Connection verified**: every model answered, with the response time for each.
- **X of Y models failed**: each failed model with the provider's status code and error. For example, `401` means the provider refused the key.

<Img src="/img/user-guide/ai/model-providers/test-connection.png" alt="Connection verified result above the Test connection button" maxWidth="800px" />

## Provider Settings

Each provider needs a few settings of its own on top of the key, such as a project or a resource name. The connection form shows them once you pick the provider.

### OpenAI

OpenAI needs no settings beyond the API key. Requests go to `api.openai.com`. The form in [Creating a Connection](#creating-a-connection) shows an OpenAI connection.

### Anthropic

Anthropic needs no settings beyond the API key. Requests go to `api.anthropic.com`.

<Img src="/img/user-guide/ai/model-providers/provider-anthropic.png" alt="Anthropic connection with the workspace-scoped key hint under API key" maxWidth="800px" />

:::warning Use a Workspace-Scoped Key
The API key must be scoped to an Anthropic workspace. IOMETE doesn't check this when you save, but every request through a key without a workspace fails with an `invalid_request_error`. **Test connection** shows the same error for each model.
:::

### Google Cloud Vertex AI

A Google Cloud connection authenticates with a service account key. The service account needs permission to call Vertex AI in the project, for example through the **Vertex AI User** role. Choose a **Model source** first, since it decides which other fields appear.

**Catalog models** (default) serves Google's own models from the Vertex AI catalog, such as Gemini, along with Claude models published on Vertex AI.

- **GCP region**: the Vertex AI region, such as `us-central1`, or `global`. The multi-region locations `us` and `eu` aren't supported. Which models a region serves is up to Google. Some Claude models are available only on `global`.
- **Project ID**: the Google Cloud project ID: 6–30 lowercase letters, digits, or hyphens, starting with a letter.

<Img src="/img/user-guide/ai/model-providers/provider-gcp-catalog.png" alt="Google Cloud connection with the Catalog models source" maxWidth="800px" />

**Self-deployed endpoint** serves a model you deployed yourself on a Vertex AI endpoint, for example from Model Garden.

- **GCP region**: the endpoint's region, such as `us-central1`. A self-deployed endpoint needs a regional location, so `global` isn't allowed.
- **Project ID**: the project that holds the endpoint.
- **Endpoint ID**: the endpoint's ID from the Google Cloud console. It's a number of up to 19 digits, or up to 63 lowercase letters, digits, or hyphens starting with a letter. `openapi` isn't allowed.
- **Dedicated host** (optional): the endpoint's dedicated DNS name, in the form `{endpoint ID}.{region}-{id}.prediction.vertexai.goog`, with no `https://`, path, or port. Copy it from the endpoint's details in the Google Cloud console. It's required if the endpoint is dedicated, and Model Garden deployments made from the Google Cloud console are dedicated by default. Once an endpoint is dedicated, Google refuses requests sent to the shared host.

<Img src="/img/user-guide/ai/model-providers/provider-gcp-endpoint.png" alt="Google Cloud connection with the Self-deployed endpoint source, Endpoint ID, and Dedicated host" maxWidth="800px" />

A self-deployed endpoint serves only the model deployed on it, through the OpenAI-compatible API. You can't add Claude models to a self-deployed endpoint connection. Add them to a **Catalog models** connection instead. The model ID you add must be a value the endpoint's serving container accepts as `model`.

### Microsoft Azure

- **Resource name**: the name of your Azure resource: 2–63 lowercase letters, digits, or hyphens, starting and ending with a letter or digit.
  - OpenAI deployments are reached at `{resource name}.openai.azure.com`. Other models deployed there that support the chat completions API, such as DeepSeek and Grok, are reached the same way.
  - Claude deployments are reached at `{resource name}.services.ai.azure.com`.

<Img src="/img/user-guide/ai/model-providers/provider-azure.png" alt="Azure connection with the Resource name field" maxWidth="800px" />

Use the resource's key as the provider key. Keep these limits in mind:

- **Claude on Azure** needs a Microsoft Foundry resource on a paid subscription, with the Azure Marketplace terms accepted on the first Claude deployment.
- **Models that accept only Microsoft Entra ID**, such as Mythos, aren't supported. They can be added, but they fail at the first request or connection test.
- **A resource that can't host the model**, or a deployment name the resource lacks, fails at the first request.

## Adding Models

A connection serves only the models you add to it. The **Models** section of the connection form lists the models the connection serves, with their **API** and **Price / 1M (in / out)**.

1. Click **Add models** and pick one or more models from the provider's list. Models the connection can't serve are shown but disabled, for example Claude models on a self-deployed Google Cloud endpoint.
2. If the model you need isn't listed, click **Create new model** at the bottom of the list, and fill in the **Create model** form:
   - **Model ID**: the ID exactly as the provider names it, such as `gpt-5.5-2026-08` or `gemini-2.5-pro`. For Azure the field is called **Deployment name**: enter the deployment name in your Azure resource, not the model name.
   - **API**: shown for Google Cloud and Azure, which serve more than one API. Choose **OpenAI-compatible** for GPT, Gemini, and other models on the OpenAI-compatible route, or **Anthropic** for Claude models.
3. Optionally, set prices for each model (see below).

<Img src="/img/user-guide/ai/model-providers/add-models.png" alt="Add models list on the connection form with Create new model at the bottom" maxWidth="800px" />

<Img src="/img/user-guide/ai/model-providers/create-model.png" alt="Create model form with Model ID and the API choice" maxWidth="500px" />

New models also appear on the **Models** tab, which lists every model ID by provider and API. You can create models there with **New model** too. A model listed for a provider can be added to any connection of that provider.

<Img src="/img/user-guide/ai/model-providers/models-tab.png" alt="Models tab with the New model button" maxWidth="800px" />

:::info Azure Deployment Names Are Shared
An Azure model ID is a deployment name, and the list is shared by all Azure connections. Each name speaks one API, so two Azure resources can't use the same deployment name for an OpenAI model and a Claude model.
:::

### Setting Model Prices

Prices are optional and you can set them any time. They're used to count spend for [budgets](#setting-a-budget) in USD. To set them, click the model's price in the **Price / 1M (in / out)** column to open **Configure model**. Enter what you pay the provider, in USD per one million tokens. IOMETE doesn't ship a price list.

- **Input**: prompt tokens not read from the cache.
- **Output**: tokens the model generates, including reasoning tokens.
- **Cache read**: prompt tokens read from the cache. Leave it blank to use the input price.
- **Cache write**: prompt tokens written to the cache. Leave it blank to use the input price.

<Img src="/img/user-guide/ai/model-providers/model-prices.png" alt="Configure model form with the Input, Output, Cache read, and Cache write prices" maxWidth="500px" />

Each price is a number from 0 to 10,000 with up to six decimal places. A price change applies to new requests only. A model with no input or output price counts no cost.

## Setting a Budget

A budget caps what a connection can spend in a calendar period. The **Budget** section is marked **Recommended**, and **Limit spend** is on by default for a new connection.

- **Unit**: **Tokens** (default) or **USD**. Tokens count prompt and completion tokens together.
- **Period**: **Day**, **Week**, or **Month** (default). Periods are calendar periods in UTC, and weeks start on Monday.
- **Limit**: the cap for each period.

<Img src="/img/user-guide/ai/model-providers/budget.png" alt="Budget section with Limit, Unit, and Period" maxWidth="800px" />

When spend reaches the limit, requests to the connection's models are refused with HTTP 429 until the period ends. The provider isn't called. A limit of `0` refuses every request. To take a connection out of service, disable it instead.

A **USD** budget needs an input and an output price on every enabled model of the connection. The form lists any models that are missing prices, with a **Set prices** link for each.

If you save with **Limit spend** off, IOMETE asks you to confirm, since spend on the connection won't be limited.

:::note Spend Can Pass the Limit Slightly
Spend is checked before a request and counted after it. Requests already in flight when the limit is reached still finish, so a period's spend can go a little over the limit.
:::

## Managing Connections

After setup, you come back here to watch spend, change settings, or retire a connection. The **Connections** tab lists every connection with its **Provider** and model count, **Provider key**, **Budget** usage, **Status**, and when it was last **Updated**. Filter by status or provider, or search by name or provider key.

Click a connection to open its detail page. It shows the connection's settings, its current budget usage, and its models with their gateway **Model name**, which you can copy.

- **Changing settings**: click **Configure**. You can change everything except the name and the provider.
- **Changing the budget**: click **Configure budget** on the **Budget** card.
- **Turning a connection off**: switch it to **Disabled**. Its models' own settings are kept, and they serve again when you turn it back on.
- **Removing a model**: remove it from the connection's **Models** table. The model stays listed for its provider, so you can add it back later.
- **Deleting a connection**: remove all of its models first, then choose **Delete** from the menu and type the connection's name to confirm. This can't be undone.

<Img src="/img/user-guide/ai/model-providers/connection-detail.png" alt="Connection detail page with the Configure and Configure budget buttons" maxWidth="800px" />

To delete a connection, open the menu next to **Configure**. **Delete** stays disabled while the connection still has models.

<Img src="/img/user-guide/ai/model-providers/connection-delete.png" alt="Connection actions menu with Delete" maxWidth="240px" />

Changes reach the gateway within about 30 seconds. Requests already in progress finish on the old settings.

To remove a model from a provider's list, use the **Models** tab. A model that a connection still serves can't be removed from the list. Remove it from those connections first.
