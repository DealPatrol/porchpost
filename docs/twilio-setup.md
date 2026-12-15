# Connect Twilio

The SMS agent runs inside the Vercel project `porchpost` (Root Directory `apps/web`), at:

| Route | Use |
| --- | --- |
| `POST https://porchpost-beta.vercel.app/api/twilio/inbound` | Twilio messaging webhook |
| `GET https://porchpost-beta.vercel.app/api/cron/auto-post` | Hourly Vercel Cron: publishes drafts with no reply for 24h |
| `GET https://porchpost-beta.vercel.app/api/health` | Returns `ok` |

## 1. Number and registration

1. In the Twilio Console, buy a number that supports both SMS and MMS in your region. Check country restrictions and messaging fees first.
2. For US application traffic over a local 10-digit number, complete the applicable A2P 10DLC brand and campaign registration and associate the number with the approved messaging service. Document owner consent and honor opt-outs.

## 2. Environment variables (Vercel → porchpost → Settings → Environment Variables)

| Name | Value |
| --- | --- |
| `DATABASE_URL` | Neon Postgres connection string. Run `DATABASE_URL=... npm run db:migrate` once before first use. |
| `TWILIO_ACCOUNT_SID` | From the Twilio Console |
| `TWILIO_AUTH_TOKEN` | From the Twilio Console. Used to verify `X-Twilio-Signature`. Required in production. |
| `TWILIO_PHONE_NUMBER` | The MMS number in E.164 format, e.g. `+15125550100` |
| `XAI_API_KEY` | Grok key from console.x.ai |
| `CRON_SECRET` | A long random string. Vercel Cron sends it as `Authorization: Bearer <CRON_SECRET>`. |
| `PUBLIC_BASE_URL` | `https://porchpost-beta.vercel.app` (the origin Twilio calls; the signature is computed over this URL) |
| `PORCHPOST_LIVE` | `1` to really publish via Buffer. Leave unset or `0` while testing. |
| `BUFFER_ACCESS_TOKEN`, `BUFFER_PROFILE_IDS` | Needed when `PORCHPOST_LIVE=1` (profile ids can also live per business in the database) |

Redeploy after changing variables.

## 3. Register the owner

With `DATABASE_URL` set, the webhook looks up the sender in the `businesses` table by `owner_phone` (E.164). Add a row per customer, for example from the Neon SQL editor:

```sql
INSERT INTO businesses (id, name, trade, town, state, services, owner_phone, owner_name, plan, buffer_profile_ids)
VALUES ('biz_example', 'Example Lawn', 'lawn', 'Cullman', 'AL', '{mowing,edging}', '+12025550100', 'Pat', 'platforms', '{}');
```

`trade` is one of `lawn`, `hvac`, `roofing`, `cleaning`. Onboarding form submissions land in `onboarding_submissions`; copy them into `businesses` once the number is approved. Without a database, the `BUSINESS_*` and `OWNER_PHONES` variables (or `PORCHPOST_BUSINESSES_FILE`) are used instead.

## 4. Point the number at the webhook

Under the number's messaging configuration, set **A message comes in** to **Webhook**, **HTTP POST**, URL:

```
https://porchpost-beta.vercel.app/api/twilio/inbound
```

Save. If you later use a custom domain, either update `PUBLIC_BASE_URL` to match the URL configured in Twilio or keep both: the handler also accepts the URL rebuilt from Vercel's `x-forwarded-host` header.

## 5. Test

With `PORCHPOST_LIVE` unset, send a non-sensitive job photo from the owner phone. Request an edit, then reply Y to test approval. Send another photo and reply N to test discard.

For a 403, check `TWILIO_AUTH_TOKEN` and that `PUBLIC_BASE_URL` plus `/api/twilio/inbound` exactly matches the webhook URL in Twilio. For "This number isn't set up", check the `businesses` row (or `OWNER_PHONES`). If images fail, check MMS capability and whether the media URL is accessible to downstream providers (Twilio media is public unless HTTP auth for media is enabled). Use only authorized photos with no visible addresses, plates or customer details.

## Cron

`apps/web/vercel.json` schedules `/api/cron/auto-post` hourly (`0 * * * *`). Vercel's Hobby plan has limited cron jobs to once per day. If a deployment is rejected because of the cron schedule, either move the project to a Pro team or change the schedule to daily (e.g. `0 15 * * *`); drafts then auto-post within a day after their 24-hour window instead of within an hour. Self-hosted schedulers can `POST` the same path with `Authorization: Bearer <CRON_SECRET>`.
