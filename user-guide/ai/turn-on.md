---
title: Turning On the AI Features
description: Turn on the IOMETE MCP Server, Model Gateway, and agents with Helm. See each switch, its default, what it needs first, and how to check it.
sidebar_label: Turning On AI Features
last_update:
  date: 12/23/2026
  author: Nurlan Mammadov
---

IOMETE's AI features ship in the data plane Helm chart, and each one is off until you turn it on. This page lists the switch for each feature, what it needs first, and how to check that it's running. It covers IOMETE 4.1.0.

## AI Feature Switches

Each AI feature has one switch under `features` in your data plane values file. All of them ship turned off, so a new install or an upgrade changes nothing until you set one.

| Feature | Helm switch | Default | What it deploys |
| -- | -- | -- | -- |
| MCP Server `BETA` | `features.mcpServer.enabled` | `false` | The `iom-mcp-server` service, which lets AI assistants such as Claude Code browse catalogs and run SQL |
| Model Gateway | `features.aiServices.enabled` | `false` | The `iom-ai-services` service, one OpenAI-compatible endpoint in front of your model providers |
| Agents | `features.aiKit.enabled` | `false` | The `iom-ai-kit` service, which runs IOMETE's AI agents, such as the one that drafts table descriptions |

Agents depend on the other two features, so turn them on in this order: MCP Server, Model Gateway, then agents.

You turn a feature on in the same values file you install IOMETE with. Then apply it with the command from [Launching IOMETE Data Plane](/resources/deployment/on-prem/install#launching-iomete-data-plane):

```bash
helm upgrade --install -n iomete-system data-plane \
  oci://iometerelease.azurecr.io/charts/iomete-data-plane-enterprise \
  --version "$IOMETE_VERSION" \
  -f example-data-plane-values.yaml
```

## Turning On the MCP Server

The MCP Server lets your users' AI assistants work with IOMETE as the users themselves, under the same access rules as the SQL Editor. Set it up once per data plane, then grant users access per domain.

### Before You Begin

The chart checks some of these when it renders, but a missing database only shows up when the server starts:

- **A public address.** Pick the address users reach IOMETE at, such as `https://iomete.example.com`. MCP clients and browsers both use it for sign-in. Cloud-hosted MCP clients also need it reachable from the internet.
- **That address in the redirect whitelist.** Add its host to `authentication.redirectUrlWhitelist`. Otherwise, sign-in sends users back to the console with no error. The shipped value `"*"` allows no host, and the chart refuses to render until you add yours.
- **The MCP database.** IOMETE creates `<prefix>mcp_db` on install and upgrade when `database.adminCredentials` is set. If you manage databases yourself, create it first and give the platform database user full access. With the default prefix, it's `iomete_mcp_db`.
- **The audit table, if you want audit records.** Tool calls are written to the `platform_event_logs` system table, which IOMETE doesn't create for you. See [System Tables](../system-tables.md#enabling-system-tables).

### Setting the Public Address

The public address is the one setting the MCP Server can't run without. To turn the server on, set the switch, the public address and the whitelist together in your values file:

```yaml
features:
  mcpServer:
    enabled: true

services:
  mcpServer:
    urls:
      public: "https://iomete.example.com"

authentication:
  redirectUrlWhitelist:
    - "iomete.example.com"
```

The chart refuses to render if `urls.public` is any of these:

- empty
- carrying a path, a query or a trailing segment such as `/mcp`
- a cluster-local name, such as one ending in `.svc.cluster.local`, or `localhost`

Use the bare origin: the scheme and host, plus a port if your address has one. Keep it the same as the platform URL your users open the console at.

### Calling the Platform Inside the Cluster

By default, the MCP Server also uses the public address for its own calls to IOMETE. Those calls leave the cluster through your load balancer and come back in. Turn on the in-cluster split to keep them inside the cluster:

```yaml
services:
  mcpServer:
    urls:
      public: "https://iomete.example.com"
      backendSplit: true
```

With `backendSplit: true`, sign-in and the console links in tool results still use `urls.public`. The server's own calls go to the IOMETE gateway's in-cluster address, which the chart works out from the release namespace. The split is available from IOMETE 4.1.0.

To send those calls to another in-cluster address, set it in `urls.internal` as a bare origin:

```yaml
services:
  mcpServer:
    urls:
      public: "https://iomete.example.com"
      backendSplit: true
      internal: "http://gateway.example.svc.cluster.local:8080"
```

The chart refuses to render if you set `urls.internal` while `backendSplit` is `false`, because the server would ignore it.

### Trusting a Private Certificate Authority

The MCP Server checks the certificate of every address it calls over HTTPS. If a private certificate authority (CA) issued the certificate for your public address, the server can't reach IOMETE until it trusts that CA. Point `caCertificates` at a Kubernetes Secret that holds your CA bundle:

```yaml
caCertificates:
  existingSecret: java-truststore
  pemKey: ca.crt
```

- `existingSecret` is the name of a Secret you create in the release namespace. The chart never creates it.
- `pemKey` is the key in that Secret that holds the PEM bundle. It defaults to `ca.crt`.

The bundle must hold the public root CAs plus every private CA the server talks to. That includes your database's CA when the database connection uses TLS. To build the bundle and the Secret, follow [Setting CA Certificates for the MCP Server](/resources/deployment/truststore#setting-ca-certificates-for-the-mcp-server).

You can skip this when the server calls a publicly trusted address. With `backendSplit: true` and the default `http://` in-cluster address, the server's calls to IOMETE need no CA bundle. Your database's CA is still needed if the database connection uses TLS.

If the Secret doesn't exist, the `iom-mcp-server` pod stays in `ContainerCreating`. If the Secret lacks the `pemKey` key, `helm upgrade` fails. `services.mcpServer.iometeTls` still works but is deprecated, and the server ignores it once `caCertificates` is set.

### Checking the MCP Server Is On

The MCP Server has no page of its own in the console, so check it from the command line. After `helm upgrade`, the `iom-mcp-server` pod becomes ready once it can reach IOMETE:

```bash
kubectl rollout status deployment/iom-mcp-server -n iomete-system
```

Then call the server at your public address. This call needs no sign-in:

```bash
curl https://iomete.example.com/mcp/version
```

A JSON answer with `"service":"iom-mcp-server"` shows that requests reach the server. Users connect their MCP clients to `https://iomete.example.com/mcp`.

A pod that stays unready usually can't reach the address it calls. Check `urls.public` or `urls.internal`, and the CA bundle.

Before users can call any tool, a domain role must grant them the **MCP server · Use** permission (`mcp/use`). The admin user created at installation, domain owners and existing `account-admin` roles already have it.

## Turning On the Model Gateway

The Model Gateway gives IOMETE's AI features one endpoint for every large language model you connect. It's off by default:

```yaml
features:
  aiServices:
    enabled: true
```

It needs the `<prefix>ai_services_db` database, `iomete_ai_services_db` with the default prefix, before its first start. IOMETE creates it when `database.adminCredentials` is set. If you manage databases yourself, create it first, or the service doesn't start.

Once it's on, the gateway serves an OpenAI-compatible API at `/llm-gateway/v1` on your IOMETE address. In 4.1.0, the console has no page for connecting model providers or choosing models. `https://iomete.example.com/ai-services/version` answers without sign-in, so you can check from the command line that the gateway is running.

{/* TODO(AI-591): link to the Model Gateway enable page */}
{/* TODO: once the console shows the Model Gateway page, describe it and link to ./model-providers.md (PR #982). */}

## Turning On Agents

Agents are the AI features that run inside IOMETE, such as drafting a table's description. Turn them on after the MCP Server and the Model Gateway:

```yaml
features:
  aiKit:
    enabled: true
```

Agents need no database. They do need the other two features, because every agent run asks a Model Gateway model and reads data through the MCP Server:

- **The MCP Server is on.** An agent reads tables as the user who runs it. That user needs the **MCP server · Use** permission (`mcp/use`) in the domain.
- **The Model Gateway is on and has at least one enabled model.** Each agent uses one model on the gateway.

The chart sends agent runs to the MCP Server and Model Gateway it deploys. To send them elsewhere, set `services.aiKit.agents.mcpUrl` or `services.aiKit.agents.modelGatewayUrl` to an `http` or `https` URL. Leave both empty in a standard install.

Once it's on, the `iom-ai-kit` service serves agent runs at `/agents/v1` on your IOMETE address. In 4.1.0, the console has no page for agents and no button that runs one. `https://iomete.example.com/ai-kit/version` answers without sign-in, so you can check from the command line that the service is running.

{/* TODO: once the console shows the Agents page and the Generate description button, describe them and link to ./agents.md (PR #983). */}
