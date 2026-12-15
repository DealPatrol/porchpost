# @porchpost/sms

The SMS front end for PorchPost. The owner texts a job photo, gets a draft back, and replies **Y** to post it. Any other reply is treated as an edit request.

| Route | Does |
| --- | --- |
| `POST /twilio/inbound` | Twilio messaging webhook. Validates `X-Twilio-Signature`, then: **photo** → Grok draft + "Reply Y to post or send edits."; **Y/YES** → publishes the latest pending draft via Buffer; **N/NO** → discards it; **any other text** → revises the draft and re-sends it. Replies with TwiML. |
| `POST /cron/auto-post` (GET also accepted for Vercel Cron) | Publishes pending drafts with no reply for 24h. Requires `Authorization: Bearer $CRON_SECRET` (or an `x-cron-secret` header). |
| `GET /health` | `ok` |

## Run locally

```bash
npm install && npm run build
BUSINESS_NAME="Green Acres Lawn Co" BUSINESS_TRADE=lawn BUSINESS_TOWN="Round Rock" BUSINESS_STATE=TX \
OWNER_PHONES=+15125550100 XAI_API_KEY=... npm start -w @porchpost/sms
```

Point your Twilio number's "A message comes in" webhook at `https://<your-host>/twilio/inbound` (use a tunnel in development).

## Vercel

Create `api/[...path].ts` in your Vercel project:

```ts
export { default } from "@porchpost/sms/vercel";
```

Add a cron that calls `/api/cron/auto-post` hourly. Vercel Cron sends `Authorization: Bearer $CRON_SECRET` automatically.

> With `DATABASE_URL` set, drafts are stored in Postgres (Neon serverless driver) and owners are resolved from the `businesses` table, falling back to the `BUSINESS_*` / `PORCHPOST_BUSINESSES_FILE` config. Without it, drafts go to a JSON file (`/tmp` on Vercel, so ephemeral). Run `npm run db:migrate` at the repo root to create the tables.

The hosted deployment serves these routes from the Next.js app instead (`apps/web/app/api/...`), using `createSmsWebHandler` / `webHandlerFromEnv`, which take a Fetch API `Request` and read the raw body for signature checks.

## Environment

| Variable | Purpose |
| --- | --- |
| `TWILIO_AUTH_TOKEN` | Validates webhook signatures. Required in production. |
| `TWILIO_SKIP_SIGNATURE` | `1` skips validation (local dev only). Validation is also skipped outside production when no token is set. |
| `PUBLIC_BASE_URL` | Public URL Twilio calls, e.g. `https://sms.example.com`. Set it if you run behind a proxy that rewrites hosts. |
| `CRON_SECRET` | Protects `/cron/auto-post`. The route returns 503 when this is unset. |
| `XAI_API_KEY`, `XAI_MODEL` | Grok (default `grok-4`) |
| `BUFFER_ACCESS_TOKEN`, `BUFFER_PROFILE_IDS` | Posting |
| `PORCHPOST_LIVE` | `1` posts for real. Otherwise approvals are dry runs. |
| `BUSINESS_NAME`, `BUSINESS_TRADE`, `BUSINESS_TOWN`, `BUSINESS_STATE`, `BUSINESS_SERVICES`, `BUSINESS_TONE`, `BUSINESS_PHONE` | Single-business config |
| `OWNER_PHONES` | Comma-separated phones allowed to approve posts (`*` = anyone, dev only) |
| `PORCHPOST_BUSINESSES_FILE` | Multi-business JSON: `[{ "business": {...}, "ownerPhones": ["+1..."], "profileIds": ["..."] }]` |
| `DATABASE_URL` | Postgres: drafts and `businesses` lookup |
| `PORCHPOST_DATA_FILE` | JSON draft store path when `DATABASE_URL` is unset (default `.porchpost/drafts.json`) |
| `PORT` | Default 3000 |

Twilio media URLs need to be publicly fetchable for Grok and Buffer to read them. That is the default unless you turned on HTTP auth for media in Twilio.
