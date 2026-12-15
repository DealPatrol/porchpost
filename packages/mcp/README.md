# @porchpost/mcp

An MCP server (stdio) that lets Claude and other MCP clients draft and schedule social posts for local service businesses.

## Install

Add this to your MCP client config (for example, Claude Desktop's `claude_desktop_config.json`):

```json
{"mcpServers":{"porchpost":{"command":"npx","args":["-y","@porchpost/mcp"],"env":{"XAI_API_KEY":"...","BUFFER_ACCESS_TOKEN":"..."}}}}
```

The server starts in **dry-run** mode: nothing is posted. To post to Buffer, add `"PORCHPOST_LIVE": "1"` (and optionally `"BUFFER_PROFILE_IDS": "id1,id2"`) to `env`.

## Tools

| Tool | Input | Does |
| --- | --- | --- |
| `draft_post` | `business`, `photoUrl?`, `notes?`, `publish?`, `profileIds?` | Writes a before/after job post with Grok, with town and service keywords. Publishes only if `publish: true` and the server is live. |
| `schedule_week` | `business`, `startDate?` (YYYY-MM-DD), `hourUtc?` (default 15), `profileIds?` | Builds 7 seasonal filler posts and schedules them in Buffer (dry run unless live). |
| `review_to_post` | `business`, `review {author, rating, text}`, `publish?`, `profileIds?` | Turns a 5-star review into a thank-you post. Rejects reviews under 5 stars. |

`business` is `{ name, trade: "lawn" | "hvac" | "roofing" | "cleaning", town, state, services[], tone?, phone?, website? }`.

In dry-run mode without `XAI_API_KEY`, `draft_post` falls back to an offline template, so you can try it with no keys.

## Programmatic use

```ts
import { createPorchPostServer, startStdioServer } from "@porchpost/mcp";
```

The `porchpost serve-mcp` CLI command runs the same server.
