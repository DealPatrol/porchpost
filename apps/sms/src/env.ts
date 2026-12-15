import { createConnector, isLive } from "@porchpost/connectors";
import { createSqlQuery, draftStoreFromEnv } from "@porchpost/engine";
import { createSmsHandler, createSmsWebHandler, type NodeHandler, type SmsAppDeps, type WebHandler } from "./app.js";
import { chainResolvers, loadAccounts, resolverFromAccounts, resolverFromDatabase } from "./config.js";

const truthy = (v: string | undefined) => ["1", "true", "yes"].includes((v ?? "").trim().toLowerCase());

/**
 * Builds app dependencies from environment variables (see README).
 * With DATABASE_URL: drafts live in Postgres and owners are looked up in the
 * `businesses` table (then BUSINESS_* / PORCHPOST_BUSINESSES_FILE as a fallback).
 * Without it: drafts go to a JSON file.
 */
export async function depsFromEnv(env: Record<string, string | undefined> = process.env): Promise<SmsAppDeps> {
  const live = isLive(env);
  const production = env.NODE_ENV === "production" || Boolean(env.VERCEL);
  const skipSignature = truthy(env.TWILIO_SKIP_SIGNATURE) || (!production && !env.TWILIO_AUTH_TOKEN);
  const databaseUrl = env.DATABASE_URL?.trim();
  const accounts = await loadAccounts(env);
  const resolveBusiness = databaseUrl
    ? chainResolvers(resolverFromDatabase(createSqlQuery(databaseUrl)), resolverFromAccounts(accounts))
    : resolverFromAccounts(accounts);
  if (!databaseUrl && !accounts.length) {
    console.warn("[porchpost-sms] No business configured. Set DATABASE_URL, BUSINESS_* env vars or PORCHPOST_BUSINESSES_FILE.");
  }
  if (skipSignature) console.warn("[porchpost-sms] Twilio signature validation is OFF (dev mode).");
  if (!live) console.warn("[porchpost-sms] Dry run: approved posts are not sent to Buffer. Set PORCHPOST_LIVE=1 to post.");

  return {
    store: await draftStoreFromEnv(env),
    connector: createConnector({ live }),
    resolveBusiness,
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

/** Node (req, res) handler configured from process.env (deps are created on first request). */
export function handlerFromEnv(env: Record<string, string | undefined> = process.env): NodeHandler {
  return createSmsHandler(() => depsFromEnv(env));
}

/** Fetch-API handler configured from process.env, for Next.js route handlers. */
export function webHandlerFromEnv(env: Record<string, string | undefined> = process.env): WebHandler {
  return createSmsWebHandler(() => depsFromEnv(env));
}
