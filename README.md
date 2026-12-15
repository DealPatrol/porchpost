# PorchPost

[![License MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FDealPatrol%2Fporchpost&root-directory=apps/web)

PorchPost is an open-source AI agent for lawn care, HVAC, roofing and cleaning businesses. Text a job photo from the field and review a local social post on the same phone.

**Demo** — Walkthrough video coming soon. The web home page shows an illustrated example.

## Features

- Grok drafts a before-and-after caption with the town and relevant services.
- Reply Y to approve, send edits or reply N to discard. A scheduled check publishes unanswered drafts after 24 hours.
- Turn supplied five-star reviews into posts and schedule weekly seasonal content by trade.
- Publish through Buffer, or use the CLI and MCP tools in dry-run mode.

The web app and core ship separately. Core instructions require the work from `claude/core`. Deploying the site alone does not activate SMS, review ingestion, recurring jobs or publishing.

## Layout

| Path | Role |
| --- | --- |
| apps/web | Next.js marketing site and onboarding API |
| apps/sms | Twilio webhook and scheduled publishing |
| packages/engine | Drafts, reviews and seasonal content |
| packages/connectors | Buffer and dry-run publishing |
| packages/cli | Terminal commands |
| packages/mcp | MCP server over stdio |
| docs | Operator guides |
| outreach | Unsent templates |

## Quick start for self-hosting

Use Node 20+ and npm. Once the core workspaces are present, build from the repository root and try an offline draft with live mode disabled.

```sh
git clone https://github.com/DealPatrol/porchpost.git
cd porchpost
npm install
npm run build
node packages/cli/dist/bin.js draft --trade lawn --town Cullman --state AL --name "Example Lawn" --services mowing --notes "Edged the walkway"
```

See [self-hosting](docs/self-host.md), [Twilio](docs/twilio-setup.md) and [Buffer](docs/buffer-setup.md). For the site alone, use [web setup](apps/web/README.md). The Deploy button targets only the site.

## CLI

After package publication, run the CLI directly with npm.

```sh
npx porchpost draft --trade lawn --town Cullman --state AL --name "Example Lawn" --services "mowing,edging" --notes "Finished the front yard"
```

Use `week` for a calendar or `review` for a supplied review. Leave `--live` off and `PORCHPOST_LIVE` unset during testing.

## MCP install

Merge into private client settings after publication. See [MCP setup](docs/mcp.md) for a local alternative.

```json
{"mcpServers":{"porchpost":{"command":"npx","args":["-y","@porchpost/mcp"],"env":{"XAI_API_KEY":"...","BUFFER_ACCESS_TOKEN":"..."}}}}
```

## Environment variables

| Name | Use |
| --- | --- |
| XAI_API_KEY | Grok drafts |
| TWILIO_ACCOUNT_SID | Twilio account identifier |
| TWILIO_AUTH_TOKEN | Verify signed requests |
| TWILIO_PHONE_NUMBER | MMS number in E.164 format |
| BUFFER_ACCESS_TOKEN | Server-side Buffer access |
| BUFFER_PROFILE_IDS | Comma-separated destinations |
| CRON_SECRET | Authorize scheduled checks |
| PORCHPOST_LIVE | Set to 1 only for real publishing |
| NEXT_PUBLIC_STRIPE_LINK_PILOT | Pilot Payment Link |
| NEXT_PUBLIC_STRIPE_LINK_STANDARD | Standard Payment Link |
| NEXT_PUBLIC_STRIPE_LINK_PRO | Pro Payment Link |
| NEXT_PUBLIC_STRIPE_LINK_AGENCY | Hosted agency Payment Link |
| NEXT_PUBLIC_SITE_URL | Public web origin for search metadata |
| ONBOARDING_WEBHOOK_URL | Optional private JSON receiver |

The site reads the public link names in [apps/web/.env.example](apps/web/.env.example). Root STRIPE_PAYMENT_LINK_* placeholders are separate. Never put credentials in public variables or commit local settings.

## Pricing

Founding pilot **$149 once for 30 days** · Standard **$97/month** · Pro **$197/month** with review replies and a monthly report · Hosted for agencies **$29/month** · Self-host **free** under [MIT](LICENSE), excluding provider costs.

## Roadmap

Direct Google Business Profile and Facebook connectors, durable onboarding storage and automated account provisioning.
