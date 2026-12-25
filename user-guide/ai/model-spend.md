---
title: Controlling Model Spend and Usage
description: Price your models, cap each Model Gateway connection with a budget, and track tokens, cost and requests in the console, audit records and traces.
sidebar_label: Spend
sidebar_position: 8
last_update:
  date: 12/24/2026
  author: Nurlan Mammadov
---

Every request through the Model Gateway costs tokens, and tokens cost money at your provider. This page shows how IOMETE counts that spend, how you cap it, and where you can see who used what. You need an [admin role](../iam/admin-roles.md) with write access to change prices and budgets.

{/* TODO: link "Model Providers" to ./model-providers.md (PR #982) and "Enabling the Model Gateway" to ./enable-model-gateway.md (PR #990) once they merge. */}

The controls work at two levels:

- **Prices** belong to a model on a connection. They turn token counts into a cost in USD.
- **Budgets** belong to a connection. A budget caps the tokens or USD that all of the connection's models spend together in a day, week or month.

The steps to add prices and turn on a budget are in Model Providers, under Setting Model Prices and Setting a Budget. This page explains what those settings do once requests flow.

## How Spend Is Counted

Knowing how spend is counted helps you read the totals and set limits that hold. The gateway records spend for each request that reaches a provider, after the request ends. It adds the request's tokens and cost to its connection's total for the current UTC day.

- **Tokens** are prompt tokens plus completion tokens. Reasoning tokens count as completion tokens.
- **Cost** is the request's tokens multiplied by the model's prices. It's rounded to a millionth of a dollar.

The cost of one request is:

```text
( uncached prompt tokens × Input
+ cache read tokens      × Cache read
+ cache write tokens     × Cache write
+ completion tokens      × Output ) ÷ 1,000,000
```

Uncached prompt tokens are the prompt tokens minus the cache reads and writes. A blank **Cache read** or **Cache write** price uses the **Input** price.

### Prices

IOMETE ships no price list, so a cost is only as accurate as the prices you enter. Enter what your provider charges you, in USD per one million tokens.

- **A model without both an Input and an Output price costs nothing.** Its tokens still count, but its cost is zero. A USD budget refuses to save until every enabled model has both prices.
- **Prices are set per connection.** The same model on two connections can carry two prices, for example a discounted contract on one account.
- **A price change applies to new requests only.** It reaches the gateway within about 30 seconds. Spend already counted keeps the old price.

### Requests the Provider Doesn't Report

Most providers report the exact token counts with each answer. When that count never arrives, the gateway estimates it, so a request can't spend for free. This happens when:

- the caller hangs up during a streamed answer or before it starts;
- the provider's stream stops before its final count;
- the provider answers successfully without any usage.

An estimate counts one token for every four characters of the prompt and the answer. Images, audio, files and other encoded data count nothing. Expect estimates to differ from your provider's bill in either direction.

### Requests That Cost Nothing

Some requests never reach the provider, or the provider refuses them. They add no tokens and no cost:

- requests the provider answers with an error, such as `401` or `500`;
- requests the gateway refuses before calling the provider, including requests refused by a budget;
- **Test connection** runs from the console.

## Budgets and What Happens When One Runs Out

A budget lets you cap what one connection spends, in **USD** or **Tokens**, for each **Day**, **Week** or **Month**. Without a budget, a connection's spend is counted but never limited.

### Periods and Resets

Periods are calendar periods in UTC, not rolling windows:

| Period | Starts | Resets |
| -- | -- | -- |
| **Day** | 00:00 UTC | At the next 00:00 UTC |
| **Week** | Monday, 00:00 UTC | At the next Monday, 00:00 UTC |
| **Month** | The 1st, 00:00 UTC | On the 1st of the next month, 00:00 UTC |

A new period starts from zero. Spend from the last period doesn't carry over. If you work in another time zone, a daily budget resets at a different local hour, for example 19:00 the day before in New York.

The limit is a number from 0 to 1,000,000,000,000. A USD limit takes up to six decimal places, and a token limit must be a whole number. Budget changes reach the gateway within about 30 seconds.

### When the Budget Runs Out

Once a connection's spend reaches its limit, the gateway refuses every request to that connection's models until the period ends:

- The caller gets HTTP `429` with the code `budget_exceeded`. The message names the connection and the time the period ends, in UTC.
- The response tells client libraries not to retry, since the period can end days later.
- The provider isn't called, so the refused request costs nothing.
- Models on other connections keep working.

IOMETE's own AI features and agents call the gateway too, so they stop answering for models on that connection as well. Each refusal also shows in the audit records and metrics described below.

To serve requests again before the period ends, raise the limit or switch **Limit spend** off. A limit of `0` refuses every request, which stops a connection without changing anything else on it.

:::note Spend Can Pass the Limit Slightly
Spend is checked before a request and counted after it. Requests already running when the limit is reached still finish. Each gateway pod also reuses a spend reading for up to 5 seconds. So a busy connection can go a little past its limit before refusals start.
:::

If the gateway can't read spend from its database, it refuses requests to connections that have a budget rather than let them through unchecked. Connections without a budget keep serving.

## Watching Spend in the Console

You can see each connection's spend for its current budget period without leaving the console. Go to **Admin** → **Model Gateway** and open the **Connections** tab.

The **Budget** column shows a usage bar for each connection:

- **Under 80%**: the bar shows the share of the limit used.
- **From 80%**: the bar turns to a warning color.
- **At or past the limit**: the bar turns red. Requests are refused until the period resets.
- **Limit of 0**: the column reads **Refuses every request**.
- **No budget**: the column reads **No budget**.

Hover over a cell to see the percentage used, the limit and the reset time in UTC. For a connection without a budget, the hover text shows this calendar month's spend in USD and tokens. Sort by **Budget** to put the connections closest to their limits first.

Open a connection to see its **Budget** card. It shows the spend against the limit, such as `$412.50 of $1,000 this month`, and the share used. It also shows the limit and when it resets. Past the limit, the card says until when requests are refused. Click **Configure budget** to change the limit, unit or period. A Read-Only Admin sees the card, but the button stays disabled.

The models table on the same page shows each model's **Price / 1M (in / out)**. A model without prices shows **Set price** instead.

Keep these details in mind when you read the numbers:

- **Spend trails requests by a few seconds**, because the gateway writes its counts in short batches.
- **Token spend rounds down**, so 4,980,000 tokens shows as `4.9M`, never as the `5M` limit.
- **Spend is per connection.** The console doesn't split it by model or by user. Use the audit records for that.

## Reading Usage From Audit Records

When you need spend per user or per model, you query the audit records. The gateway writes one record for each chat request from a signed-in caller, however the request ended. Records land in the `platform_event_logs` system table. The table must exist, and the gateway's audit switch must be on. Both are covered in Enabling the Model Gateway.

{/* TODO: link "Enabling the Model Gateway" to ./enable-model-gateway.md#recording-gateway-activity once PR #990 merges. */}

A chat record has the action `model_gateway_chat:<gateway model name>` and the caller's `user_id`. Its JSON `payload` holds the request's metadata:

| Field | What it holds |
| -- | -- |
| `decision` | `allow`, `deny` (refused by the gateway, a budget included), `error` (failed after the provider was called) or `cancelled` (the caller left) |
| `code` | The gateway's error code, such as `budget_exceeded` |
| `connection`, `provider`, `provider_model` | Where the request went |
| `usage_source` | `provider` (exact counts), `estimated` or `unreported` (no tokens) |
| `prompt_tokens`, `completion_tokens` | Token counts. Cache and reasoning counts appear when the provider reports them. |
| `cost_micro_usd` | The cost in millionths of a dollar. Missing when the model has no prices. |
| `trace_id` | The request's trace ID, which matches its span in your trace store |

A record never holds a prompt, an answer or a credential. Records can repeat, so keep the first record for each `__id__`. This query sums the last 7 days of spend by user and model:

```sql
SELECT user_id,
       get_json_object(payload, '$.connection')                               AS connection,
       substring_index(action, ':', -1)                                       AS model,
       count(*)                                                               AS requests,
       sum(cast(get_json_object(payload, '$.prompt_tokens') AS BIGINT))       AS prompt_tokens,
       sum(cast(get_json_object(payload, '$.completion_tokens') AS BIGINT))   AS completion_tokens,
       sum(cast(get_json_object(payload, '$.cost_micro_usd') AS BIGINT)) / 1e6 AS cost_usd
FROM (
  SELECT *, row_number() OVER (PARTITION BY __id__ ORDER BY __ts__) AS rn
  FROM spark_catalog.iomete_system_db.platform_event_logs
  WHERE service = 'iom-ai-services'
    AND action LIKE 'model_gateway_chat:%'
    AND occurred_at >= current_timestamp() - INTERVAL 7 DAYS
)
WHERE rn = 1
GROUP BY 1, 2, 3
ORDER BY cost_usd DESC;
```

To find refused requests, filter on `get_json_object(payload, '$.code') = 'budget_exceeded'`. Admin changes are recorded in the same table. Changes to a connection's budget and a model's prices appear as `model_gateway:update_connection` and `model_gateway:update_model`, with the admin's `user_id`.

Audit records are a history, not the budget ledger. They're written in the background, and a record can be dropped if the event stream is down for long. The budget counts from its own ledger in the gateway database, which audit outages don't affect.

## Monitoring Tokens and Budget Refusals

You can watch token use and lost spend records in Grafana, next to the gateway's health. Two panels of the **IOMETE Model Gateway** dashboard relate to spend:

- **Token rate** shows tokens per second, by kind: prompt, completion, cache read, cache write and reasoning. It counts only provider-reported tokens, never estimates.
- **Lost records** shows spend records and audit records the gateway dropped. A dropped spend record is never counted toward a budget, so investigate any value above zero.

Turning on the dashboard and its built-in alerts is covered in Enabling the Model Gateway. The built-in alerts don't fire on budgets. To be told when a connection hits its budget, add a Grafana alert rule on this query:

```text
sum by (endpoint) (increase(model_gateway_requests_total{outcome="budget_exceeded"}[5m])) > 0
```

`endpoint` is the gateway model name, whose first part is the connection name.

## Exporting Request Traces

You can follow single requests in your own tracing tool by sending the gateway's traces to an OpenTelemetry collector. Set `tracing.otlpEndpoint` in the data plane values file to the base URL of an OTLP/HTTP receiver:

```yaml
tracing:
  otlpEndpoint: "http://tempo.observability.svc.cluster.local:4318"
```

Then apply the file with `helm upgrade`, as when you installed IOMETE. The gateway and the AI Kit service both post their spans to `<otlpEndpoint>/v1/traces`. IOMETE ships no collector, so the URL must point at one you run, such as Grafana Tempo, Jaeger or an OpenTelemetry Collector.

- **Format:** an `http` or `https` base URL with a host. Leave out `/v1/traces`, user credentials, a query string and a fragment. The chart refuses any other value when you render it.
- **Empty value:** the default. Nothing is exported.

Each chat request that reaches a provider records a span named `chat <provider model>`. It carries the gateway model name, connection and provider, and the input and output token counts. Its trace ID matches `trace_id` in the request's audit record, so you can move from a costly request to its full trace.

If a caller sends its own `traceparent` header, the gateway joins that trace. A caller that marks its trace as not sampled gets no span recorded. Spans leave in the background in batches, and no request waits on the collector. If the collector is unreachable for long, spans are dropped and requests carry on.
