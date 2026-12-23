---
title: AI Features Overview
description: Learn what the IOMETE MCP Server, Model Gateway, and agents do, how they fit together, and which of them IOMETE 4.1.0 makes available.
sidebar_label: Overview
last_update:
  date: 12/24/2026
  author: Nurlan Mammadov
---

IOMETE's AI features let AI tools work with your lakehouse under the same access rules as your users. They come in three parts: the MCP Server, the Model Gateway, and agents. This page explains what each part does, how they connect, and what IOMETE 4.1.0 ships.

Each part is off by default. An admin turns it on in the data plane Helm chart.
{/* TODO(AI-1238): link "turns it on" to ./turn-on.md once it is on main (PR #986). */}

## The Three AI Features

Each part solves a different problem, so you can turn on only the ones you need.

### MCP Server

The MCP Server lets AI assistants, such as Claude Code or Cursor, browse your catalogs and run read-only SQL. It speaks the Model Context Protocol (MCP), so any MCP client can connect to it at your IOMETE address followed by `/mcp`.

- **It runs as the signed-in user.** Users sign in with their IOMETE account or a [personal access token](../access-tokens/personal.md). Each tool call sees only the data that user sees in the SQL Editor.
- **Data security policies apply.** Access, row filter, and masking policies shape every query an assistant runs.
- **Access is granted per domain.** A user calls tools only in domains where one of their roles holds **MCP server · Use**.
- **It blocks statements that change data.** By default, `run_query` accepts read-only statements only.
- **Every call is audited.** Each tool call writes one record to the `platform_event_logs` [system table](../system-tables.md).

{/* TODO(AI-1240): link the MCP client setup to ./mcp/connect.md once it is on main (PR #987). */}
{/* TODO(AI-1239): link "MCP server · Use" to ./mcp/access.md once it is on main (PR #984). */}

### Model Gateway

The Model Gateway gives IOMETE one OpenAI-compatible endpoint in front of your large language model providers. It serves that endpoint at `/llm-gateway/v1` on your IOMETE address.

- **One route to many providers.** It connects to OpenAI, Anthropic, Google Cloud Vertex AI, and Azure.
- **Keys stay in IOMETE.** Provider keys live in IOMETE's secret store, and callers never see them.
- **Callers use their IOMETE identity.** A request needs a valid IOMETE token from a user who belongs to a domain.
- **Spend has limits.** Each provider connection can carry a token or USD budget per day, week, or month.
- **Requests are audited.** Each request writes one record of metadata to `platform_event_logs`, never the prompt or the answer.

{/* TODO(AI-591): link to ./enable-model-gateway.md once it is on main (PR #990). */}
{/* TODO: link provider setup to ./model-providers.md once it is on main (PR #982). */}

### Agents

An agent is an AI feature that does one job inside IOMETE. Each agent sends its requests to one Model Gateway model, and reads data through the MCP Server as the user who runs it.

IOMETE ships one agent, **Table metadata**. It suggests descriptions for a table and its columns from the table's schema. It saves nothing, so users review its suggestions and keep the ones they accept.

{/* TODO: link to ./agents.md once it is on main (PR #983). */}

## How a Request Moves Through IOMETE

Every AI request enters through your IOMETE address, the same one users open the console at. The IOMETE gateway sends it on to the right service.

```mermaid
flowchart TB
  A["AI assistant"] --> G
  C["IOMETE console"] --> G
  P["Your application"] --> G
  G["IOMETE gateway<br/>(your IOMETE address)"] -->|"/mcp"| M["MCP Server"]
  G -->|"/agents/v1"| K["Agents"]
  G -->|"/llm-gateway/v1"| L["Model Gateway"]
  K --> M
  K --> L
  M --> D["IOMETE platform<br/>catalogs, SQL, compute"]
  L --> X["Model providers"]
```

- **An AI assistant** calls the MCP Server, which runs catalog and SQL calls on the IOMETE platform as the signed-in user.
- **An agent** asks a Model Gateway model what to do, and reads table data through the MCP Server.
- **Your own application** can call the Model Gateway with an IOMETE token, like any OpenAI-compatible client.
- **The Model Gateway** calls the provider with the stored key, checks the budget, and records the request.

## What's Available in IOMETE 4.1.0

Not every part is ready for you to use yet. In 4.1.0, the MCP Server is the only part you can set up and use end to end.

| Part | Status in 4.1.0 | Helm switch | What you can do |
| -- | -- | -- | -- |
| MCP Server | Available, beta | `features.mcpServer.enabled` | Turn it on, grant access per domain, and connect AI assistants |
| Model Gateway | Service only | `features.aiServices.enabled` | Deploy the service and check that it runs. The console has no page yet for connecting providers or adding models |
| Agents | Coming | `features.aiKit.enabled` | Deploy the service. The console has no Agents page and no **Generate description** button yet |

Agents depend on both other parts. An agent needs a Model Gateway model, and 4.1.0 gives you no console page to add one. Agents become usable once the console Model Gateway and Agents pages ship.

This page is updated with each release that makes another part available.

## Where to Go Next

Pick the page that matches what you're trying to do.

| You want to | Read |
| -- | -- |
| Turn on an AI feature with Helm | Turning On AI Features |
| Give users MCP access in a domain | MCP Access |
| Connect Claude Code, Cursor, or another assistant | Connecting an Assistant |
| Look up an MCP tool's arguments and limits | MCP Tools |
| Deploy the Model Gateway and check it | Enabling the Model Gateway |
| Connect model providers and set budgets (coming) | Model Providers |
| Pick the model each agent uses (coming) | Agents |
| Fix an error from an AI feature | Troubleshooting |

{/* TODO: turn each row into a link once the page is on main:
  ./turn-on.md (PR #986), ./mcp/access.md (PR #984), ./mcp/connect.md (PR #987),
  ./mcp/tools.md (PR #985), ./enable-model-gateway.md (PR #990),
  ./model-providers.md (PR #982), ./agents.md (PR #983), ./troubleshooting.md (PR #989). */}
