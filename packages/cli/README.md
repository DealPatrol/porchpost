# porchpost (CLI)

```bash
npx porchpost draft --name "Green Acres Lawn Co" --trade lawn --town "Round Rock" --state TX \
  --services "mowing,mulching" --photo https://example.com/job.jpg --notes "mulched 3 beds"
```

Every command is a **dry run** unless you pass `--live` (or set `PORCHPOST_LIVE=1`).

| Command | Does |
| --- | --- |
| `porchpost draft [--photo URL] [--notes TEXT] [--publish]` | Writes a before/after job post with Grok. With `--publish`, posts via Buffer (dry run unless `--live`). |
| `porchpost week [--start YYYY-MM-DD] [--hour-utc 15]` | Builds a week of seasonal filler posts and schedules them (dry run unless `--live`). |
| `porchpost review --author NAME --rating 5 --text TEXT [--publish]` | Turns a 5-star review into a post. |
| `porchpost serve-mcp` | Runs the PorchPost MCP server on stdio. |

Business flags: `--name`, `--trade` (lawn, hvac, roofing, cleaning), `--town`, `--state`, `--services` (comma-separated), `--tone`, `--phone`, or `--business file.json`. Other flags: `--profile-ids`, `--json`, `--help`.

Environment: `XAI_API_KEY`, `XAI_MODEL` (default `grok-4`), `BUFFER_ACCESS_TOKEN`, `BUFFER_PROFILE_IDS`, `PORCHPOST_LIVE`. In a dry run without `XAI_API_KEY`, `draft` uses an offline template.
