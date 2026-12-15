# Self-host PorchPost

Use Node 20.19+ and npm. Follow the [root quick start](../README.md#quick-start-for-self-hosting) on a checkout that includes the core workspaces. If packages/cli still contains only a placeholder, the core build is pending. The [web site](../apps/web/README.md) runs independently.

## Run the SMS service

1. Copy the root .env.example to an untracked .env. Add the business settings below using your actual values. Keep the owner list restricted to verified E.164 numbers.
2. Add XAI_API_KEY for Grok, TWILIO_AUTH_TOKEN for signatures and a private random CRON_SECRET. Set PUBLIC_BASE_URL to the external HTTPS origin of the SMS server.
3. From the repository root, load the file explicitly and start the compiled service.

```dotenv
BUSINESS_NAME="Example Lawn"
BUSINESS_TRADE=lawn
BUSINESS_TOWN=Cullman
BUSINESS_STATE=AL
BUSINESS_SERVICES=mowing,edging
OWNER_PHONES=+12025550100
PORCHPOST_LIVE=0
PORT=3001
```

```sh
node --env-file=.env apps/sms/dist/server.js
```

Check GET /health on port 3001. Put the service behind HTTPS and follow [Twilio setup](twilio-setup.md) and [Buffer setup](buffer-setup.md). Dry run prevents publishing, but provider calls can still cost money.

## Operate continuously

Set DATABASE_URL to a Postgres database and run `npm run db:migrate`; drafts and businesses are then stored there and owners are looked up in the `businesses` table. Without it, set PORCHPOST_DATA_FILE to a private persistent path on a single server (JSON file store). Back up drafts and restrict access to photos and phone numbers.

Schedule an hourly POST to /cron/auto-post on the SMS origin with an Authorization header containing Bearer followed by a space and the CRON_SECRET value. Inject it from scheduler secrets. An unanswered draft becomes eligible after 24 hours and publishes on the next successful check. Monitor failed responses.

Run the CLI week command weekly for seasonal content. Supply approved five-star reviews to review or review_to_post from your own review source. Deduplicate review IDs before triggering publication. The web form does not configure these jobs.
