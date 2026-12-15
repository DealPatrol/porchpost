# PorchPost web

Use Node 20.19+ or a current LTS. From apps/web run the following for an isolated install.

```sh
npm ci --workspaces=false
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000. Check with `npm run lint` and `npm run build`, then use `npm start` for production.

On Vercel select Next.js and set Root Directory to apps/web. Set NEXT_PUBLIC_SITE_URL to the production HTTPS origin and add public Stripe Payment Links before building. Redeploy after changing public values. Missing links send visitors to the form with their plan selected. Checkout does not provision accounts.

POST /api/onboarding validates JSON and logs only trade and plan. Set ONBOARDING_WEBHOOK_URL to a trusted private HTTPS receiver to forward all fields, including contact details. Return 2xx within eight seconds. Failed delivery returns 502. Without a receiver, contact details are discarded. Add durable storage, abuse controls and a privacy notice before collecting live leads.
