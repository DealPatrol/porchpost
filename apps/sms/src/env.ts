import { join } from "node:path";
import { createConnector, isLive } from "@porchpost/connectors";
import { JsonFileDraftStore } from "@porchpost/engine";
import { createSmsHandler, type NodeHandler, type SmsAppDeps } from "./app.js";
import { loadAccounts, resolverFromAccounts } from "./config.js";

const truthy = (v: string | undefined) => ["1", "true", "yes"].includes((v ?? "").trim().toLowerCase());

/** Builds app dependencies from environment variables (see README). */
export async function depsFromEnv(env: Record<string, string | undefined> = process.env): Promise<SmsAppDeps> {
  const live = isLive(env);
  const production = env.NODE_ENV === "production" || Boolean(env.VERCEL);
  const skipSignature = truthy(env.TWILIO_SKIP_SIGNATURE) || (!production && !env.TWILIO_AUTH_TOKEN);
  const dataFile = env.PORCHPOST_DATA_FILE ?? (env.VERCEL ? "/tmp/porchpost-drafts.json" : join(process.cwd(), ".porchpost", "drafts.json"));
  const accounts = await loadAccounts(env);
  if (!accounts.length) console.warn("[porchpost-sms] No business configured. Set BUSINESS_* env vars or PORCHPOST_BUSINESSES_FILE.");
  if (skipSignature) console.warn("[porchpost-sms] Twilio signature validation is OFF (dev mode).");
  if (!live) console.warn("[porchpost-sms] Dry run: approved posts are not sent to Buffer. Set PORCHPOST_LIVE=1 to post.");

  return {
    store: await JsonFileDraftStore.open(dataFile),
    connector: createConnector({ live }),
    resolveBusiness: resolverFromAccounts(accounts),
    // In dry runs without an XAI key, fall back to template posts so the flow can be tried end to end.
    xai: { apiKey: env.XAI_API_KEY, model: env.XAI_MODEL, offlineFallback: !live },
    twilioAuthToken: env.TWILIO_AUTH_TOKEN,
    skipSignature,
    publicBaseUrl: env.PUBLIC_BASE_URL,
    cronSecret: env.CRON_SECRET,
    live,
    log: (m) => console.error(`[porchpost-sms] ${m}`),
  };
}

/** Handler configured from process.env (deps are created on first request). */
export function handlerFromEnv(env: Record<string, string | undefined> = process.env): NodeHandler {
  return createSmsHandler(() => depsFromEnv(env));
}
