# PorchPost web

Use Node 20.19+ or a current LTS. The site imports the `@porchpost/engine` and `@porchpost/sms` workspaces, so install from the repository root.

```sh
npm ci                       # at the repository root
cd apps/web
cp .env.example .env.local
npm run build:deps           # compiles the workspace packages the API routes use
npm run dev
```

Open http://localhost:3000. Check with `npm run lint` and `npm run build`, then use `npm start` for production.

On Vercel select Next.js and set Root Directory to apps/web. Set NEXT_PUBLIC_SITE_URL to the production HTTPS origin and add public Stripe Payment Links before building. Redeploy after changing public values. Missing links send visitors to the form with their plan selected. Checkout does not provision accounts.

`npm run build` compiles those workspace packages first, then runs `next build`, so the default Vercel build works with Root Directory `apps/web` (Vercel installs from the repository root lockfile).

Pricing buttons use `NEXT_PUBLIC_STRIPE_LINK_*`, which Next.js inlines at build time; set them in Vercel for Production and redeploy. In each Stripe Payment Link set the after-payment redirect to `https://porchpost-beta.vercel.app/onboarding?plan=platforms&paid=1` for `NEXT_PUBLIC_STRIPE_LINK_PLATFORMS` ($89/month per platform; enable adjustable quantity 1–6) and `?plan=agency&paid=1` for `NEXT_PUBLIC_STRIPE_LINK_AGENCY` (or `/thank-you?...`, which forwards there). Old `?plan=pilot|standard|pro` links map to `platforms`. The form preselects the plan and records `paid=true`. The paid flag comes from the redirect URL and is not proof of payment: confirm it in Stripe.

POST /api/onboarding validates JSON and logs only plan, trade, platform count, SMS consent and paid. With `DATABASE_URL` set it stores the submission in `onboarding_submissions` and upserts a `businesses` row keyed on the owner mobile in E.164 (10-digit numbers get +1), the same format inbound SMS uses (run `npm run db:migrate` first). SMS consent is optional; when given, the server records its own timestamp (`sms_consent_at`) and its own copy of the consent wording (`sms_consent_text`). Selected platforms and the platforms where page setup was requested are stored in `platforms` and `platforms_setup`. Set ONBOARDING_WEBHOOK_URL to a trusted private HTTPS receiver to also forward all fields, including contact details. Return 2xx within eight seconds. Failed delivery returns 502. With neither set, contact details are discarded. Add abuse controls before collecting live leads. The privacy policy is at /privacy and the terms (including SMS terms) at /terms.

The SMS agent runs from this project too: `/api/twilio/inbound`, `/api/cron/auto-post` (hourly cron in `vercel.json`) and `/api/health`. See [Twilio setup](../../docs/twilio-setup.md).
