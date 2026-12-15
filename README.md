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

The Vercel project (Root Directory `apps/web`) serves both the site and the SMS agent: `/api/twilio/inbound` (Twilio webhook), `/api/cron/auto-post` (hourly Vercel Cron) and `/api/health`. Set the Twilio number's messaging webhook to `https://porchpost-beta.vercel.app/api/twilio/inbound` (HTTP POST). See [Twilio setup](docs/twilio-setup.md).

## Layout

| Path | Role |
| --- | --- |
| apps/web | Next.js marketing site and onboarding API |
| apps/sms | Twilio webhook and scheduled publishing |
| packages/engine | Drafts, reviews, seasonal content, JSON and Postgres draft stores |
| db/migrations | Postgres schema (`npm run db:migrate`) |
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

## Database

With `DATABASE_URL` set (Neon Postgres recommended on Vercel), drafts, businesses and onboarding submissions are stored in Postgres; without it, drafts go to a JSON file for self-hosting. Apply the schema once, and again after pulling new migrations:

```sh
DATABASE_URL=postgres://... npm run db:migrate
```

## Environment variables

| Name | Use |
| --- | --- |
| DATABASE_URL | Postgres (Neon) for drafts, businesses and onboarding submissions |
| PUBLIC_BASE_URL | Public origin Twilio calls, e.g. https://porchpost-beta.vercel.app |
| XAI_API_KEY | Grok drafts |
| TWILIO_ACCOUNT_SID | Twilio account identifier |
| TWILIO_AUTH_TOKEN | Verify signed requests |
| TWILIO_PHONE_NUMBER | MMS number in E.164 format |
| BUFFER_ACCESS_TOKEN | Server-side Buffer access |
| BUFFER_PROFILE_IDS | Comma-separated destinations |
| CRON_SECRET | Authorize scheduled checks |
| PORCHPOST_LIVE | Set to 1 only for real publishing |
| NEXT_PUBLIC_STRIPE_LINK_PLATFORMS | $89/month per platform Payment Link (quantity 1–6) |
| NEXT_PUBLIC_STRIPE_LINK_AGENCY | Hosted agency Payment Link |
| NEXT_PUBLIC_SITE_URL | Public web origin for search metadata |
| ONBOARDING_WEBHOOK_URL | Optional private JSON receiver |

The site reads the public link names in [apps/web/.env.example](apps/web/.env.example). Root STRIPE_PAYMENT_LINK_* placeholders are separate. Never put credentials in public variables or commit local settings.

## Pricing

**$89/month per platform**: Facebook is the base platform and each extra platform (Instagram, Google Business Profile, Nextdoor, TikTok, ...) adds $89/month. If a business has no page on a platform yet, setup is included (local keywords, categories and bio). Hosted for agencies **$29/month** · Self-host **free** under [MIT](LICENSE), excluding provider costs.

## Roadmap

Direct Google Business Profile and Facebook connectors, and automated account provisioning from onboarding submissions.
