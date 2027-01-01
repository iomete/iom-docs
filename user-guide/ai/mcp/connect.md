---
title: Connecting an AI Assistant Through MCP
description: Connect Claude Code, Claude Desktop, Cursor, Codex or Devin to the IOMETE MCP server, sign in, approve tool calls and run a first prompt.
sidebar_label: Connecting an Assistant
sidebar_position: 2
last_update:
  date: 12/23/2026
  author: Nurlan Mammadov
---

The IOMETE MCP server lets an AI assistant browse your catalogs and run SQL as you, with your own data access. This page shows you how to add the server to your assistant, sign in with your IOMETE account and run a first prompt.

## Before You Begin

Each assistant needs the same three things, so check them once before you start:

- **The MCP endpoint.** It's your IOMETE address followed by `/mcp`, for example `https://iomete.example.com/mcp`. Use the address you open the console at.
- **MCP access in a domain.** Your admin grants it through a role that holds **MCP server · Use**. Without it, every tool call is refused.
  {/* TODO(AI-1239): link "grants it" to ./access.md once it is on main (PR #984). */}
- **An active compute cluster** in that domain, for any tool that runs SQL.

The MCP server is off by default, so your admin turns it on first.
{/* TODO(AI-1238): link "turns it on" to ../turn-on.md once it is on main (PR #986). */}

The server serves desktop and command-line assistants. Assistants that run inside a web browser can't connect. Cloud-hosted assistants, such as Claude Desktop custom connectors and Devin, connect from their vendor's servers. They work only when your IOMETE address is reachable from the internet.

## How Sign-In Works

You sign in with your IOMETE account, so you never paste a password into your assistant. The server supports two ways to authenticate.

**Browser sign-in (OAuth).** Add the endpoint with no credentials. The first time your assistant connects, it registers itself with the server and opens your browser at the IOMETE sign-in page. After you sign in, the browser hands control back to the assistant. If you're already signed in to the console in that browser, sign-in finishes without asking for your password. Your assistant then renews the session on its own. When renewal fails, it asks you to sign in again.

**Personal access token.** Your assistant sends a token in a header, so there's no browser step. Create one as [Personal Access Tokens](../../access-tokens/personal.md) describes. Send the raw token as `X-API-Token: <token>`, or as `Authorization: Bearer <token>` where a client only offers that. A token keeps working until it expires or you revoke it. Use one for cloud agents, remote machines and CI. Keep it in an environment variable, not in a config file you share.

Either way, every tool call runs as you and sees only the data you can see in the SQL Editor.

## Connecting Your Assistant

Pick your assistant below. Each example names the server `iomete`; any name works, but it appears in tool names and prompts. Replace `https://iomete.example.com` with your IOMETE address.

### Claude Code

1. Add the server:

   ```bash
   claude mcp add --transport http iomete https://iomete.example.com/mcp
   ```

2. Start Claude Code, run `/mcp`, select **iomete** and choose **Authenticate**.
3. Sign in to IOMETE in the browser window that opens.

Back in `/mcp`, the server shows as connected. To use a token instead, add `--header "X-API-Token: $IOMETE_TOKEN"` to the `claude mcp add` command and skip the sign-in steps.

### Claude Desktop

1. Open **Settings** > **Connectors** and click **Add custom connector**.
2. Enter a name, such as `IOMETE`, and the endpoint URL, then click **Add**.
3. If the dialog asks for an OAuth client, choose automatic registration. IOMETE registers clients on the fly and doesn't accept a preset client identity.
4. Click **Connect** next to the connector and sign in to IOMETE.

To use a token instead, add a custom request header named `X-API-Token` with your token as the value, and skip the sign-in. Claude Desktop reaches the server from Anthropic's cloud, so your IOMETE address must be public. On a private network, use Claude Code instead.

### Cursor

1. Add the server to `~/.cursor/mcp.json`, or to `.cursor/mcp.json` in one project:

   ```json
   {
     "mcpServers": {
       "iomete": {
         "url": "https://iomete.example.com/mcp"
       }
     }
   }
   ```

2. Restart Cursor and turn the server on in its MCP settings.
3. When the server shows that it needs sign-in, click it and sign in to IOMETE.

To use a token, add `"headers": { "X-API-Token": "${env:IOMETE_TOKEN}" }` next to `url`.

### Codex

In the Codex CLI:

1. Add the server:

   ```bash
   codex mcp add iomete --url https://iomete.example.com/mcp
   ```

2. Sign in:

   ```bash
   codex mcp login iomete --scopes iomete
   ```

3. Run `/mcp` in Codex. The server shows as **Enabled, Authenticated (OAuth)**.

On a machine with no browser, add `--no-browser` to the login command and open the printed URL on another device. To use a token instead, export it as `IOMETE_TOKEN` and add `--bearer-token-env-var IOMETE_TOKEN` to `codex mcp add`. With a token, `/mcp` shows the server as not authenticated, which is expected; ask a question to check it works.

In the Codex desktop app, open **Settings** > **Plugins**, then **Add** > **Add MCP server**. Set **Type** to **Streamable HTTP**, enter the endpoint URL and click **Save**. Your first question opens the IOMETE sign-in. The desktop app supports browser sign-in only, because it can't read your shell's environment variables. It shares its configuration with the CLI, so a server you added in one shows in the other.

### Devin

Devin in the cloud connects with a personal access token only; browser sign-in doesn't work there yet. It connects from Cognition's servers, so your IOMETE address must be public. You need the **Manage MCP Servers** permission in Devin.

1. Open **Customize** > **MCPs**, click **+** and choose **New MCP**.
2. Enter a name and a short description.
3. Choose **HTTP** as the transport and enter the endpoint URL.
4. Under **Authentication**, choose **Authorization header**. Set the header key to `X-API-Token` and the value to your raw token, with no `Bearer` prefix.
5. Click **Add**, then **Test tools** on the server's page.

The Devin CLI on your own machine supports both methods:

```bash
# With a token
devin mcp add --transport http iomete https://iomete.example.com/mcp -s user -H "X-API-Token: $IOMETE_TOKEN"

# With browser sign-in
devin mcp add --transport http iomete https://iomete.example.com/mcp -s user
devin mcp login iomete --scopes iomete
```

The `-s user` flag adds the server for every project. Without it, the server exists only in the current directory.

## Approving the First Tool Call

Your assistant asks before it calls an IOMETE tool, so you stay in control of what runs. The first request usually comes when you ask about your data. The assistant names the tool, such as `whoami` or `run_query`, and shows the arguments it wants to send.

You typically choose to allow the call once, allow that tool from now on, or deny it. In Claude Code, the choices are **Yes**, **Yes, and don't ask again** for that tool, and **No**.

The server marks catalog and lookup tools as read-only. It marks `run_query`, `explain_query` and `cancel_query` as potentially destructive, so many assistants keep asking before each of those calls. By default the server runs read statements only, whatever you approve. For each tool, see the MCP tools reference.
{/* TODO(AI-1241): link "MCP tools reference" to ./tools.md once it is on main (PR #985). */}

## Running Your First Prompt

A first prompt confirms the connection end to end, from sign-in to a query result. The server ships a prompt, `discover-then-query`, that teaches your assistant to look up domains, clusters and tables before it writes SQL.

Load the prompt, then ask your question:

- **Claude Code:** type `/mcp__iomete__discover-then-query`.
- **Claude Desktop and Cursor:** pick **discover-then-query** from the prompts the IOMETE server offers.
- **Other assistants:** ask in plain words, for example "Follow IOMETE's discover-then-query workflow."

Then ask something small, for example:

```text
Which domains and compute clusters can I use? Then show 5 rows from one table you can read.
```

A good answer follows this order:

1. It calls `whoami` and `list_domains`, then `list_compute_clusters`, and names the domain and cluster it picked.
2. It finds a table with `list_catalogs`, `list_namespaces` and `list_tables`, or with `search_tables`.
3. It runs a `SELECT` with a `LIMIT` through `run_query` and shows the rows.

Results are capped in rows and bytes, so use the assistant to explore and shape queries, not to export data.

## Troubleshooting

Most connection problems come from the sign-in redirect, the network path or missing access.

| What you see | What to do |
| --- | --- |
| Sign-in sends you to the console, and the assistant never connects. | Your admin must add the IOMETE address to the sign-in redirect whitelist. |
| A tool call fails with `denied.permission` and names `mcp/use`. | Ask your admin for MCP access in that domain. A new grant takes up to 35 seconds to apply. |
| Claude Desktop or Devin can't reach the server. | Your IOMETE address isn't reachable from the internet. Use Claude Code, Cursor or Codex on your own machine. |
| The assistant reports a certificate error. | Your IOMETE address uses a private certificate authority. Make your assistant trust it. For Claude Code, set `NODE_EXTRA_CA_CERTS` to your CA bundle. |
| Sign-in fails with `Client ID '...' not found`. | The server dropped your assistant's registration, which happens after 90 days unused, or after 7 days if it never signed in. Sign in again from the assistant, for example `/mcp` > **Reauthenticate** in Claude Code. If that fails, remove the server and add it again. |
| The assistant asks you to sign in again. | Your session expired and couldn't be renewed. Sign in again from the assistant. |
| A SQL tool asks you to choose a cluster. | The domain has no active compute cluster, or more than one. Start one, or name it in your prompt. |
