---
title: Calling Agents and Models From Your Own Apps
description: Call IOMETE agents and Model Gateway models from your own code with a personal access token, an OpenAI client, and the agent API.
sidebar_label: API
sidebar_position: 5
last_update:
  date: 12/24/2026
  author: Nurlan Mammadov
---

The models and agents behind IOMETE's AI features are open to your own code too. Your applications reach both through your IOMETE address, with the same token:

| API | Base URL | What it serves |
| -- | -- | -- |
| **Model Gateway** | `https://iomete.example.com/llm-gateway/v1` | The models your admin connected, behind an OpenAI-compatible API |
| **Agents** | `https://iomete.example.com/agents/v1` | IOMETE's agents, such as the table metadata agent |

Replace `iomete.example.com` with your own IOMETE address. For the rest of the IOMETE API, see the [API Reference](../api-reference.md).

{/* TODO: link "connected" to ./model-providers.md once PR #982 is merged. */}
{/* TODO: link "IOMETE's agents" to ./agents.md once PR #983 is merged. */}

## Before You Begin

Each API checks who you are and what you may do, so confirm these first:

- **An admin has set up what you call.** The Model Gateway needs at least one enabled model. An agent needs a model picked for it in **Admin** → **Agents**.
- **You have a personal access token.** Create one in **Settings** → **Access Tokens**, as described in [Personal Access Tokens](../access-tokens/personal.md).
- **You have the access each call needs:**

| Call | What you need |
| -- | -- |
| Any Model Gateway route | Membership in at least one domain. Models belong to the whole deployment, so no role permission is checked. |
| List agents | The **Use MCP server** permission in a domain you belong to, or any admin role |
| Run an agent | Membership in the run's domain, and the **Use MCP server** permission there |

Grant **Use MCP server** through [domain permissions](../iam/domain-authorization.md).

{/* TODO: link "Admin → Agents" to ./agents.md#picking-a-model-for-an-agent once PR #983 is merged. */}
{/* TODO(AI-1239): link "Use MCP server" to ./mcp/access.md once PR #984 is merged. */}

## Authenticating Requests

Both APIs accept the same IOMETE credential, so one token serves your whole application. Send it in the `Authorization` header with the `Bearer` scheme:

```bash
export IOMETE_TOKEN="<your personal access token>"

curl https://iomete.example.com/llm-gateway/v1/models \
  -H "Authorization: Bearer $IOMETE_TOKEN"
```

A console session token works the same way. For applications, prefer a personal access token, since you control its expiry and can revoke it.

Access changes reach the APIs after a short delay, because each caches who you are:

- **A revoked token** stops working on the Model Gateway within about 90 seconds.
- **A removed domain membership** stops applying on the Model Gateway within about 40 seconds.

Keep tokens out of source code. Read them from an environment variable or a secret store, as the examples on this page do.

## Calling a Model

The Model Gateway speaks the OpenAI API, so any OpenAI client library works once you point it at the gateway. It serves two routes:

- `GET /llm-gateway/v1/models` lists the models you can call. `GET /llm-gateway/v1/models/{name}` returns one of them.
- `POST /llm-gateway/v1/chat/completions` sends a chat request, buffered or streamed.

### Finding a Model Name

You call a model by its gateway model name, not by the provider's model ID. The name is `{connection name}-{model ID}`, with the model ID lowercased and each run of other characters turned into one hyphen. For example, the model `gpt-5.5-2026-08` on the connection `openai-prod` is `openai-prod-gpt-5-5-2026-08`.

The models route returns every name you can call:

```json
{
  "object": "list",
  "data": [
    {
      "id": "openai-prod-gpt-5-5-2026-08",
      "object": "model",
      "created": 1766448000,
      "owned_by": "iomete"
    }
  ]
}
```

`owned_by` is always `iomete`, and the list doesn't say which provider serves a model. It leaves out agent aliases, such as `agent-table-metadata`, because each belongs to one agent. A model an admin adds or turns off shows up in the list within about 5 seconds.

{/* TODO: link "gateway model name" to ./model-providers.md once PR #982 is merged. */}

### Sending a Chat Request

The request and answer follow OpenAI's chat completions format. With `curl`:

```bash
curl https://iomete.example.com/llm-gateway/v1/chat/completions \
  -H "Authorization: Bearer $IOMETE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "openai-prod-gpt-5-5-2026-08",
    "messages": [
      {"role": "user", "content": "Describe Apache Iceberg in one sentence."}
    ]
  }'
```

With the OpenAI Python SDK, set `base_url` to the gateway and pass your token as the API key:

```python
import os

from openai import OpenAI

client = OpenAI(
    base_url="https://iomete.example.com/llm-gateway/v1",
    api_key=os.environ["IOMETE_TOKEN"],
)

response = client.chat.completions.create(
    model="openai-prod-gpt-5-5-2026-08",
    messages=[{"role": "user", "content": "Describe Apache Iceberg in one sentence."}],
)
print(response.choices[0].message.content)
```

The answer is a standard chat completion, with the model's reply in `choices[0].message.content` and token counts in `usage`.

To stream the answer, set `"stream": true`, or pass `stream=True` in the SDK. The gateway relays each server-sent event as the provider sends it. If you hang up mid-stream, the gateway cancels the provider request.

The gateway serves Claude models through the same format and translates the request for the provider. If a request to such a model sets no output limit, the gateway sends a limit of 4,096 tokens.

## Running an Agent

An agent does a whole job for you, such as drafting a table's descriptions, and returns a structured result. You run it as yourself, so it sees only what you can see.

### Listing Agents

`GET /agents/v1` returns each agent with its ID and whether it can run:

```bash
curl https://iomete.example.com/agents/v1 \
  -H "Authorization: Bearer $IOMETE_TOKEN"
```

```json
[
  {
    "id": "table-metadata",
    "version": "1",
    "enabled": true,
    "reason": null,
    "reasonCode": null
  }
]
```

When `enabled` is `false`, `reasonCode` says why, and `reason` explains it in a sentence:

- **`model_unavailable`**: the agent has no model, or its model is turned off.
- **`gateway_refused`**: the Model Gateway refused you, for example because you belong to no domain.
- **`gateway_unanswered`**: the Model Gateway didn't answer within 5 seconds.

### Starting a Run

`POST /agents/v1/{agent ID}/runs` runs the agent. The body has three fields:

- **`domain`** (required): the ID of the domain to run in. Find it in **Settings** → **General**.
- **`params`** (required): the agent's own input.
- **`limits`** (optional): lower caps for this run. See [Limits and Budgets](#limits-and-budgets).

For the table metadata agent, `params` names the table with `catalog`, `namespace`, and `table`. Optional fields choose what it describes:

- **`describe.table`**: `false` to skip the table description. The default is `true`.
- **`describe.columns`**: `all` (default), `undescribed`, or `none`. Or send `describe.names`, a list of column names, instead.
- **`useSamples`**: `true` to send up to 20 sample values per column to the model. The default is `false`, which sends catalog metadata only.
- **`computeCluster`**: the compute cluster to read samples on, by ID or name. It's used only with `useSamples`.

{/* TODO: link the table metadata agent to ./table-descriptions.md once PR #993 is merged. */}

### Reading the Event Stream

By default a run answers with a stream of server-sent events, so you can show progress while it works:

```bash
curl -N https://iomete.example.com/agents/v1/table-metadata/runs \
  -H "Authorization: Bearer $IOMETE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "domain": "default",
    "params": {"catalog": "spark_catalog", "namespace": "sales", "table": "orders"}
  }'
```

```text
event: run.started
data: {"runId": "0f9c6d1e-5b8a-4c1e-9d0f-3a2b7c4e8f61"}

event: tool.called
data: {"tool": "describe_table"}

event: run.progress
data: {"done": 1, "total": 1, "unit": "batches"}

event: run.completed
data: {"output": {"tableDescription": "Each row is one customer order ...", "columns": [{"name": "order_id", "description": "Unique ID of the order."}], "notDescribed": [], "schemaTruncated": false, "samplesUnavailable": null, "tableDescriptionWithheld": false}, "toolCalls": 1}
```

The events arrive in this order:

| Event | Data |
| -- | -- |
| `run.started` | `runId`, the run's ID. Always first. |
| `tool.called` | `tool`, the name of each tool the agent calls |
| `run.progress` | `done`, `total`, and `unit`, as the run works through its steps. `total` is left out when unknown. |
| `run.completed` | `output`, the agent's result, and `toolCalls`, the number of tool calls. Last on success. |
| `run.failed` | `error`, in the agents error format, and `toolCalls`. Last on failure. |

The HTTP status is already `200` when the stream starts, so a failed run ends with `run.failed`, not an error status. Check the last event, not the status. During a long wait, the stream sends a `: ping` comment every 10 seconds, which most clients ignore. Closing the connection cancels the run.

### Getting the Result as JSON

If you don't need progress, ask for the result alone with `Accept: application/json`. The answer is `{"runId": ..., "output": {...}}`, sent once the run ends:

```python
import os

import requests

response = requests.post(
    "https://iomete.example.com/agents/v1/table-metadata/runs",
    headers={
        "Authorization": f"Bearer {os.environ['IOMETE_TOKEN']}",
        "Accept": "application/json",
    },
    json={
        "domain": "default",
        "params": {"catalog": "spark_catalog", "namespace": "sales", "table": "orders"},
    },
    timeout=330,
)
response.raise_for_status()
output = response.json()["output"]
print(output["tableDescription"])
for column in output["columns"]:
    print(column["name"], "-", column["description"])
```

Nothing reaches the connection until the run ends, which can take up to the run's time limit. Set your client's read timeout above it, as `timeout=330` does for the default 300 seconds. A failed run answers with its error status and body, the same error a stream ends with.

The table metadata agent saves nothing. Your code reads the suggestions and decides which to save.

## Limits and Budgets

Both APIs cap what one caller can use, so you know when to retry and when to stop.

**Agent runs.** Each run is capped at 20 model requests, 50 tool calls, 200,000 tokens, and 300 seconds. Send `limits` to lower any of them for one run:

```json
{"limits": {"requests": 10, "toolCalls": 20, "tokens": 50000, "seconds": 120}}
```

A value above the agent's own cap is refused with `400`. A run that uses up its requests, tool calls, or tokens fails with `RUN_LIMIT_REACHED`. A run that runs out of time fails with `504`.

**Connection budgets.** An admin can give each Model Gateway connection a budget in tokens or USD per UTC day, week, or month. Weeks start on Monday. Once the budget is spent, every model on that connection answers `429 budget_exceeded` until the period ends. The answer sets `x-should-retry: false`, so the OpenAI SDKs don't retry it. An agent run whose model is on that connection fails with `503`. A few requests can pass the limit, because spend is counted after each request ends.

**Capacity.** The Model Gateway has no per-user rate limit. When it's at capacity, it answers `429 rate_limited` with a `Retry-After` header of a few seconds. The OpenAI SDKs wait and retry on their own.

**Request size.** A chat request body can be up to 10 MiB, and a larger one gets `400`. An agent run body can be up to 128 KiB, and a larger one gets `413`.

{/* TODO: link "budget" to ./model-spend.md once PR #992 is merged. */}

## Handling Errors

Each API answers errors in its own format, so match on the code field, not the message text.

### Model Gateway Errors

The gateway's own errors use the OpenAI error shape, with `type` set to `iomete_gateway_error`:

```json
{
  "error": {
    "message": "...",
    "type": "iomete_gateway_error",
    "code": "unknown_endpoint"
  }
}
```

An error from the provider comes back as the provider sent it. Every answer carries an `x-iomete-request-id` header. Share it with your admin when you report a problem.

| Status | `code` | What it means |
| -- | -- | -- |
| `400` | `invalid_request` | The body is malformed or over 10 MiB. |
| `401` | `invalid_token` | The token is missing, expired, or revoked. |
| `403` | `domain_access_denied` | You belong to no domain. |
| `404` | `unknown_endpoint` | No model has that name, or it's turned off. |
| `429` | `budget_exceeded` | The connection's budget is spent. The message says when the period ends. Don't retry. |
| `429` | `rate_limited` | The gateway is at capacity. Retry after `Retry-After`. |
| `500` | `internal_error` | The gateway failed. Retry, then report the request ID. |
| `502`, `504` | `upstream_error` | The provider refused the stored key, couldn't be reached, or timed out. |
| `503` | `identity_unavailable`, `secrets_unavailable` | A platform service the gateway depends on is down. Retry later. |

### Agent Errors

The agent API uses IOMETE's platform error format:

```json
{
  "errorMessage": "...",
  "errorCode": "RUN_LIMIT_REACHED",
  "status": 422
}
```

| Status | `errorCode` | What it means |
| -- | -- | -- |
| `400` | `BAD_INPUT` | The body, `params`, or `limits` is invalid. The message names the field. |
| `401` | `UNAUTHORIZED` | The token is missing or invalid. |
| `403` | `FORBIDDEN` | You aren't in the domain, or you lack **Use MCP server** there. A run can also fail this way when a tool refuses you. |
| `404` | `NOT_FOUND` | No agent has that ID. |
| `404` | `TABLE_NOT_FOUND` | The table metadata agent can't find the table in the data catalog. |
| `413` | `REQUEST_ENTITY_TOO_LARGE` | The body is over 128 KiB. |
| `422` | `RUN_LIMIT_REACHED` | The run used up its requests, tool calls, or tokens. |
| `422` | `MODEL_OUTPUT_UNUSABLE` | The model gave no usable answer. |
| `422` | `MODEL_CONTEXT_TOO_LONG` | The run outgrew the model's context window. |
| `422` | `TOOL_RESULT_ERROR` | A tool returned an error that ended the run. |
| `502` | `BAD_GATEWAY` | The Model Gateway refused you, or a model or tool call failed. |
| `503` | `SERVICE_UNAVAILABLE` | The agent has no model, the model is rate limited or over budget, or the service is busy. |
| `504` | `GATEWAY_TIMEOUT` | The run ran out of time, or a model or tool call timed out. |

The agent API retries a model request that gets `429` or `503` up to three times before the run fails. For more fixes, see the AI troubleshooting guide.

{/* TODO(AI-1246): link "AI troubleshooting guide" to ./troubleshooting.md#model-gateway-errors once PR #989 is merged. */}
