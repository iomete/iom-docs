---
title: Enabling the Model Gateway
description: Turn on the IOMETE Model Gateway with Helm, check that it runs, and see who can call it, what it records, and how to monitor it.
sidebar_label: Enabling the Model Gateway
sidebar_position: 7
last_update:
  date: 12/23/2026
  author: Nurlan Mammadov
---

The Model Gateway is one OpenAI-compatible endpoint in front of the large language models you connect to IOMETE. IOMETE's AI features call it, and so can your own applications. It ships in the data plane Helm chart and stays off until you turn it on. This page covers IOMETE 4.1.0.

{/* TODO(AI-589): once the gateway checks the model_gateway/use permission, add a section on granting it, the roles that already hold it, and the upgrade note. */}

## Before You Begin

The gateway stops at startup if its database is missing, so check these first:

- **The gateway database.** The gateway stores its connections and models in `<prefix>ai_services_db`, which is `iomete_ai_services_db` with the default prefix. IOMETE creates it on install and upgrade when `database.adminCredentials` is set. If you manage databases yourself, create it before the first rollout and give the platform database user full access.
- **A direct database address, if you use a connection pooler.** The gateway runs its schema migrations at startup, and they can't run through a transaction pooler. Set `database.directHost` and `database.directPort` to the PostgreSQL server itself.
- **Network egress to your providers.** The gateway calls each provider from the data plane, for example `api.openai.com` or `api.anthropic.com`. Allow that traffic in your firewall or proxy.

## Turning On the Gateway

You turn on the gateway with one switch in the data plane values file you install IOMETE with:

```yaml
features:
  aiServices:
    enabled: true
```

Then apply the file with the command from [Launching IOMETE Data Plane](/resources/deployment/on-prem/install#launching-iomete-data-plane):

```bash
helm upgrade --install -n iomete-system data-plane \
  oci://iometerelease.azurecr.io/charts/iomete-data-plane-enterprise \
  --version "$IOMETE_VERSION" \
  -f example-data-plane-values.yaml
```

The chart deploys the `iom-ai-services` service. Its settings live under `services.aiServices`, and the defaults suit most installs:

| Setting | Default | What it controls |
| -- | -- | -- |
| `replicas` | `1` | Number of gateway pods |
| `logLevel` | `""` (info) | Log level: `debug`, `info`, `warn` or `error` |
| `resources` | 50m CPU and 128Mi requested, 500m CPU and 512Mi limit | Pod CPU and memory |
| `terminationGracePeriodSeconds` | `45` | Time a stopping pod gets to finish open requests |
| `platformAudit.enabled` | `true` | Whether the gateway writes audit records. See [Recording Gateway Activity](#recording-gateway-activity). |

The chart refuses to render an unknown `logLevel`, and a grace period too short for the gateway to drain.

## Checking the Gateway Runs

You can confirm the gateway is up from the command line before you add any models. After `helm upgrade`, wait for the rollout:

```bash
kubectl rollout status deployment/iom-ai-services -n iomete-system
```

A new pod reports ready only once it can reach its database. Then call the version route at your IOMETE address, which needs no sign-in:

```bash
curl https://iomete.example.com/ai-services/version
```

A JSON answer with `"service":"iom-ai-services"` shows that requests reach the gateway. If the pod restarts in a loop instead, check that the gateway database exists and that the platform database user can reach it.

Once the gateway runs, the console shows **Model Gateway** under **AI** in the **Admin** sidebar. Go to **Admin** → **Model Gateway** to connect model providers and add the models the gateway serves. Until you add one, the gateway has no model to call.

{/* TODO: link "connect model providers" to ./model-providers.md once PR #982 is merged. */}

## Calling the Gateway

Applications reach the gateway at `/llm-gateway/v1` on your IOMETE address, for example `https://iomete.example.com/llm-gateway/v1`. Use that as the base URL in any OpenAI client library. The gateway serves these routes:

- `POST /llm-gateway/v1/chat/completions` sends a chat request to a model, with or without streaming.
- `GET /llm-gateway/v1/models` lists the models a caller can use.

Each request signs in with an IOMETE credential in the `Authorization: Bearer` header. That's a user's session token or a personal access token.

```bash
curl https://iomete.example.com/llm-gateway/v1/models \
  -H "Authorization: Bearer $IOMETE_TOKEN"
```

## Who Can Call the Gateway

In IOMETE 4.1.0, any user who belongs to at least one domain can call every enabled model. Models belong to the whole deployment, not to a domain, and no role permission limits who calls them. A user with no domain gets `403`.

Access changes don't apply at once, because the gateway caches each caller's identity for 30 seconds:

- **A removed domain membership** stops working within about 40 seconds: the gateway's 30 seconds plus the platform's 10.
- **A revoked personal access token** stops working within about 90 seconds: the gateway's 30 seconds plus the platform's 60.

Changing connections and models needs an [admin role](../iam/admin-roles.md). Read-Only Admin can view them but not change them.

## Recording Gateway Activity

The gateway writes an audit record for each admin change, each refused admin change, and each chat request. A chat record holds the request's metadata, such as the caller, model and token counts. It never holds a prompt or an answer.

Records go to the `platform_event_logs` system table through the internal event stream. Two things must be in place for them to land:

- **`features.internalEventStream.enabled` is `true`**, which is the default.
- **The `platform_event_logs` table exists.** IOMETE doesn't create it for you. See [Enabling System Tables](../system-tables.md#enabling-system-tables).

Recording never blocks a request. If the event stream is unreachable, the gateway serves the request and drops the record. To stop recording, set `services.aiServices.platformAudit.enabled` to `false`.

## Monitoring the Gateway

The IOMETE monitoring chart ships a Grafana dashboard and alert rules for the gateway, so you can watch it without extra setup. They need `monitoring.enabled: true` in the data plane values, which adds the scrape annotations to the gateway pods.

The **IOMETE Model Gateway** dashboard shows request rate, failure ratio, response times, in-flight requests, token rate and pods ready. The alert rules fire after 5 minutes on any of these:

- More than 5% of chat requests fail, with at least 5 failures in the window.
- No gateway pod is ready.
- Prometheus can't scrape the gateway's metrics.

To change the threshold or timing, edit `modelGatewayAlert` in the monitoring chart values.
