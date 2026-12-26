# PorchPost agent-distribution kit

Postiz-style distribution for PorchPost: make PorchPost a tool that AI agents can call, then list it where people and agents look for MCP servers.

Status on Dec 26, 2026: the MCP server and CLI exist in this repo, but neither package is published to npm yet (`@porchpost/mcp` and `porchpost` both return 404 on the npm registry). Until they are published, every `npx` snippet below fails for outside users. Use the local-build snippets, or publish first (see "Before listing").

Nothing in this file submits, publishes, or pays for anything. Every listing is a draft for Cole to review and submit himself.

## What Postiz did, and what copies over

- Postiz exposes a public API, webhooks, a CLI, and a hosted MCP server, and it is open source. Agents can post through it without a person opening a dashboard.
- It appeared in the Claude and ChatGPT integration directories, which is distribution inside the tools people already use.
- It publishes machine-readable docs.

What does not copy over: Postiz also has about 44.5k GitHub stars, a founder with about 30.7k X followers, and the founder says it spends about $30k a month on creators. PorchPost should copy the agent-callable part, not assume the audience.

PorchPost one-up: the same agent-callable posting, narrowed to local service businesses, with owner approval before anything publishes, plus the weekly Google Business Profile pack from `tools/gbp_pack.py`.

## Before listing (blockers)

1. Publish `@porchpost/mcp` and `porchpost` to npm, or document the local build as the only install path. Publishing to npm is free, but it is a public release, so Cole decides.
2. Keep the server in dry-run by default (`PORCHPOST_LIVE` unset). Listings should say drafts are not published until approved.
3. Do not list a hosted remote MCP URL. `packages/mcp` is stdio only today.

## Local build (works today, no npm publish)

From a clone of this repo, Node 20+:

```sh
npm install
npm run build
```

Then point the client at `packages/mcp/dist/bin.js`.

## Claude Desktop

File: `claude_desktop_config.json`. Merge this entry and keep any other servers.

Local build:

```json
{
  "mcpServers": {
    "porchpost": {
      "command": "node",
      "args": ["/absolute/path/to/porchpost/packages/mcp/dist/bin.js"]
    }
  }
}
```

After npm publication:

```json
{
  "mcpServers": {
    "porchpost": {
      "command": "npx",
      "args": ["-y", "@porchpost/mcp"]
    }
  }
}
```

Restart Claude Desktop and confirm `draft_post`, `schedule_week`, and `review_to_post` are listed. Leave `XAI_API_KEY` and `BUFFER_ACCESS_TOKEN` out for offline template drafts. Add keys only in private client settings, never in this repo.

## Cursor

File: `.cursor/mcp.json` in a project, or the global `~/.cursor/mcp.json`.

```json
{
  "mcpServers": {
    "porchpost": {
      "command": "node",
      "args": ["/absolute/path/to/porchpost/packages/mcp/dist/bin.js"]
    }
  }
}
```

After npm publication, use `"command": "npx"` and `"args": ["-y", "@porchpost/mcp"]`.

## ChatGPT

ChatGPT custom connectors expect a remote MCP server over HTTPS. PorchPost's MCP server runs over stdio on the user's machine, so there is no ChatGPT connector snippet that works today. Do not publish a remote endpoint just to get listed. If a remote endpoint is built later, it needs authentication and must stay dry-run unless the owner approves publishing.

Until then, ChatGPT can still use the CLI through a person: build locally and run `node packages/cli/dist/bin.js draft ...` as shown in the README.

## Try it (dry-run)

```json
{
  "business": {
    "name": "Example Lawn",
    "trade": "lawn",
    "town": "Cullman",
    "state": "AL",
    "services": ["mowing"]
  },
  "notes": "Trimmed the walkway edges",
  "publish": false
}
```

Call `draft_post` with that input. `publish` stays false.

## Listing copy (draft)

Name: PorchPost

Short description: Open-source MCP server and CLI that drafts local social posts for lawn care, HVAC, roofing, and cleaning businesses. Dry-run by default; the owner approves before anything publishes.

Long description: PorchPost turns a job note or photo description into a local social post draft with the town and service. It can build a weekly seasonal calendar and turn a supplied 5-star review into a thank-you post. Tools: draft_post, schedule_week, review_to_post. Publishing goes through Buffer only when live mode is explicitly enabled. MIT licensed.

Category: social media, local business.

Do not claim customers, results, rankings, or AI citations in any listing.

## Submission checklist (zero cost)

Checked Dec 26, 2026. Directories change; re-check each submit page before submitting. Cole submits; nothing here is submitted automatically.

| Directory | Current state | Cost | Action |
| --- | --- | --- | --- |
| Official MCP Registry | Publish with the `mcp-publisher` CLI. It points at a package such as npm. | No fee stated | Wait until `@porchpost/mcp` is on npm. Best first listing, because other directories read from it. |
| Glama | Add a server with the GitHub repo URL. Also syncs the official registry. | Listing free; paid boosts exist | Free listing only. Do not buy a boost. |
| awesome-mcp-servers (punkpeye) | Fork, add one line under the right category, open a pull request. | Free | Draft the line; Cole opens the PR if he wants it public. |
| Smithery | Connection proxy and accounts shut down Oct 31, 2026. It remains a public directory. | No fee stated for a directory listing | Check whether new listings are accepted before preparing one. |
| mcp.so | Submit form takes a repo URL. A paid submission ($39 one-time) publishes immediately; a free review option is mentioned by a third-party directory guide. | $39 paid option | Use only a free route, if one is offered. The $39 option needs Cole's approval. Do not pay. |
| PulseMCP | Submissions paused (page last updated Sep 3, 2026). It says it picks up servers from the Official MCP Registry. | Not stated | Skip for now. Publishing to the official registry covers it later. |
| Claude Connectors Directory | For remote connectors; a paid Claude plan is noted by a directory guide. | Plan cost | Skip until a remote endpoint exists. |
| OpenAI plugin directory | For packaged plugins/connectors. | No fee stated | Skip until a remote endpoint exists. |

## Draft line for awesome-mcp-servers

```md
- [DealPatrol/porchpost](https://github.com/DealPatrol/porchpost) - Drafts local social posts for service businesses (lawn care, HVAC, roofing, cleaning). Dry-run by default; owner approves before publishing.
```

## Spend

$0. Optional later, only with Cole's approval: mcp.so paid submission, $39. npm publishing is free but public.
