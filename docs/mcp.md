# MCP over stdio

Install Node 20+ on the client machine. After the package is published, merge this entry into your MCP client’s private JSON settings. Preserve any other servers.

```json
{"mcpServers":{"porchpost":{"command":"npx","args":["-y","@porchpost/mcp"],"env":{"XAI_API_KEY":"...","BUFFER_ACCESS_TOKEN":"..."}}}}
```

For a local core build, use `node` as the command and an args array containing the absolute path to packages/mcp/dist/bin.js. Omit both placeholder keys for an offline draft or supply credentials privately. Restart the client and check that draft_post, schedule_week and review_to_post are listed.

Try draft_post with this input.

```json
{"business":{"name":"Example Lawn","trade":"lawn","town":"Cullman","state":"AL","services":["mowing"]},"notes":"Trimmed the walkway edges","publish":false}
```

Inspect the wording and town. Leave PORCHPOST_LIVE unset for dry runs. For authorized publishing, configure [Buffer](buffer-setup.md) and add BUFFER_PROFILE_IDS and PORCHPOST_LIVE set to "1" in the server environment. In live mode schedule_week can queue content. Require confirmation in your client before allowing tool calls that publish or schedule.
