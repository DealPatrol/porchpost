import type { IncomingMessage, ServerResponse } from "node:http";
import type { PostingConnector } from "@porchpost/connectors";
import {
  autoPostDue,
  formatPost,
  generatePost,
  reviseDraft,
  type Draft,
  type DraftStore,
  type GenerateOptions,
} from "@porchpost/engine";
import type { BusinessResolver } from "./config.js";
import { safeEqual, twiml, validateTwilioSignature } from "./twilio.js";

export const APPROVE_PROMPT = "Reply Y to post or send edits.";
const YES = new Set(["y", "yes", "yep", "yeah", "ok", "okay", "post", "post it"]);
const NO = new Set(["n", "no", "skip", "cancel", "discard"]);

export interface SmsAppDeps {
  store: DraftStore;
  connector: PostingConnector;
  resolveBusiness: BusinessResolver;
  /** Options for Grok calls (apiKey, model, fetch...). */
  xai?: GenerateOptions;
  /** TWILIO_AUTH_TOKEN; required unless skipSignature. */
  twilioAuthToken?: string;
  /** Skip signature validation (local dev only). */
  skipSignature?: boolean;
  /** Public base URL Twilio calls (e.g. https://sms.example.com); used to rebuild the signed URL. */
  publicBaseUrl?: string;
  /** CRON_SECRET for /cron/auto-post. */
  cronSecret?: string;
  /** Label replies as dry runs when not live. */
  live?: boolean;
  now?: () => Date;
  log?: (msg: string) => void;
}

export interface InboundSms {
  From: string;
  Body?: string;
  NumMedia?: string;
  MediaUrl0?: string;
  MediaContentType0?: string;
  [key: string]: string | undefined;
}

function draftMessage(draft: Draft, intro: string): string {
  return `${intro}\n\n${formatPost(draft.content)}\n\n${APPROVE_PROMPT}`;
}

/** Core SMS logic, independent of HTTP. Returns the reply text. */
export async function handleInboundSms(msg: InboundSms, deps: SmsAppDeps): Promise<string> {
  const now = deps.now?.() ?? new Date();
  const from = msg.From?.trim();
  if (!from) return "Missing sender.";
  const account = await deps.resolveBusiness(from);
  if (!account) return "This number isn't set up with PorchPost yet. Ask your PorchPost admin to add your phone.";
  const { business } = account;
  const body = (msg.Body ?? "").trim();
  const numMedia = Number(msg.NumMedia ?? "0") || 0;
  const dry = deps.live === false ? " (dry run: nothing was actually posted)" : "";

  // 1) Photo in -> new draft.
  if (numMedia > 0 && msg.MediaUrl0) {
    const type = msg.MediaContentType0 ?? "image/jpeg";
    if (!type.startsWith("image/")) return "Please send a photo (JPG or PNG) of the job.";
    const content = await generatePost({ business, photoUrl: msg.MediaUrl0, notes: body || undefined }, deps.xai);
    // Expire any older pending drafts for this owner so "Y" is unambiguous.
    for (const old of await deps.store.list({ status: "pending", ownerPhone: from })) {
      await deps.store.update(old.id, { status: "expired" }, now);
    }
    const draft = await deps.store.create(
      { content, source: "photo", ownerPhone: from, businessId: business.id, photoUrl: msg.MediaUrl0 },
      now,
    );
    return draftMessage(draft, "Here's your draft post:");
  }

  const pending = await deps.store.latestPending(from);
  const lower = body.toLowerCase().replace(/[.!]+$/, "");

  // 2) Y -> publish.
  if (YES.has(lower)) {
    if (!pending) return "No draft waiting. Text a job photo and I'll write a post.";
    await deps.store.update(pending.id, { status: "approved" }, now);
    try {
      const result = await deps.connector.publish(
        { text: formatPost(pending.content), photoUrl: pending.photoUrl },
        { profileIds: account.profileIds },
      );
      await deps.store.update(pending.id, { status: "posted", postedAt: now.toISOString(), externalId: result.id, error: undefined }, now);
      return `Posted!${dry} Text another job photo anytime.`;
    } catch (err) {
      const error = (err as Error).message;
      deps.log?.(`publish failed for ${pending.id}: ${error}`);
      await deps.store.update(pending.id, { status: "pending", error }, now);
      return "Couldn't post right now. Reply Y to try again in a few minutes.";
    }
  }

  // 3) N -> discard.
  if (NO.has(lower)) {
    if (!pending) return "Nothing to discard. Text a job photo to start a new post.";
    await deps.store.update(pending.id, { status: "expired" }, now);
    return "Draft discarded. Text a job photo to start a new one.";
  }

  // 4) Anything else -> revise.
  if (!body) return "Text a job photo (add a note about the job if you like) and I'll write a post.";
  if (!pending) return "No draft waiting. Text a job photo (add a note about the job) and I'll write a post.";
  const revised = await reviseDraft(pending, body, { ...deps.xai, business, now });
  const saved = await deps.store.update(
    pending.id,
    { content: revised.content, revisions: revised.revisions, updatedAt: revised.updatedAt },
    now,
  );
  return draftMessage(saved, "Updated draft:");
}

/** Publishes pending drafts with no reply for 24h. */
export async function runAutoPost(deps: SmsAppDeps) {
  const now = deps.now?.() ?? new Date();
  return autoPostDue(
    deps.store,
    async (draft) => {
      const account = draft.ownerPhone ? await deps.resolveBusiness(draft.ownerPhone) : undefined;
      return deps.connector.publish(
        { text: formatPost(draft.content), photoUrl: draft.photoUrl },
        { profileIds: account?.profileIds },
      );
    },
    { now },
  );
}

// ---------------------------------------------------------------- HTTP layer

/** Framework-neutral request: what the router needs. */
export interface SmsHttpRequest {
  method: string;
  /** Path plus query string, e.g. "/api/twilio/inbound". */
  path: string;
  /** Lower-cased header lookup. */
  header: (name: string) => string | undefined;
  /** Raw, unparsed body (form-encoded for Twilio). */
  body: string;
  /** Origin as seen by the server (fallback when no proxy headers are present). */
  origin?: string;
}

export interface SmsHttpResponse {
  status: number;
  contentType: string;
  body: string;
}

const text = (status: number, body: string): SmsHttpResponse => ({ status, contentType: "text/plain; charset=utf-8", body });

/**
 * URLs Twilio may have signed for this request. The configured PUBLIC_BASE_URL
 * comes first; the URL rebuilt from proxy headers (x-forwarded-proto/host, as
 * set by Vercel) is also accepted so a custom domain keeps working.
 */
export function candidateUrls(req: Pick<SmsHttpRequest, "path" | "header" | "origin">, publicBaseUrl?: string): string[] {
  const urls: string[] = [];
  if (publicBaseUrl) urls.push(`${publicBaseUrl.replace(/\/+$/, "")}${req.path}`);
  const host = req.header("x-forwarded-host")?.split(",")[0]?.trim() ?? req.header("host");
  if (host) {
    const proto = req.header("x-forwarded-proto")?.split(",")[0]?.trim() ?? (req.origin?.startsWith("https:") ? "https" : "http");
    urls.push(`${proto}://${host}${req.path}`);
  } else if (req.origin) {
    urls.push(`${req.origin}${req.path}`);
  }
  return [...new Set(urls)];
}

/** Backwards-compatible single URL helper. */
export function requestUrl(req: IncomingMessage, publicBaseUrl?: string): string {
  return candidateUrls({ path: req.url ?? "/", header: nodeHeader(req) }, publicBaseUrl)[0] ?? `http://localhost${req.url ?? "/"}`;
}

function cronAuthorized(req: SmsHttpRequest, secret: string): boolean {
  const auth = req.header("authorization");
  const provided = auth?.startsWith("Bearer ") ? auth.slice(7) : req.header("x-cron-secret");
  return Boolean(provided) && safeEqual(provided!, secret);
}

type DepsSource = SmsAppDeps | (() => Promise<SmsAppDeps>);

function depsGetter(source: DepsSource): () => Promise<SmsAppDeps> {
  let promise: Promise<SmsAppDeps> | undefined;
  return () => {
    promise ??= typeof source === "function" ? source() : Promise.resolve(source);
    // Retry initialization on the next request if it failed.
    promise.catch(() => (promise = undefined));
    return promise;
  };
}

/**
 * Routes POST /twilio/inbound, GET|POST /cron/auto-post and GET /health.
 * Paths match by suffix, so "/api/twilio/inbound" works too.
 */
export async function routeSmsRequest(req: SmsHttpRequest, getDeps: () => Promise<SmsAppDeps>): Promise<SmsHttpResponse> {
  const path = req.path.split("?")[0]!.replace(/\/+$/, "");
  if (path.endsWith("/health") || path === "") return text(200, "ok");

  if (path.endsWith("/twilio/inbound")) {
    if (req.method !== "POST") return text(405, "Method Not Allowed");
    const deps = await getDeps();
    const params = Object.fromEntries(new URLSearchParams(req.body)) as Record<string, string>;
    if (!deps.skipSignature) {
      if (!deps.twilioAuthToken) {
        deps.log?.("TWILIO_AUTH_TOKEN is not set; rejecting webhook (set TWILIO_SKIP_SIGNATURE=1 for local dev).");
        return text(500, "Twilio auth token not configured");
      }
      const signature = req.header("x-twilio-signature");
      const ok = candidateUrls(req, deps.publicBaseUrl).some((url) => validateTwilioSignature(deps.twilioAuthToken!, signature, url, params));
      if (!ok) {
        deps.log?.("Rejected webhook with an invalid Twilio signature (check PUBLIC_BASE_URL matches the webhook URL in Twilio).");
        return text(403, "Invalid Twilio signature");
      }
    }
    let reply: string;
    try {
      reply = await handleInboundSms(params as InboundSms, deps);
    } catch (err) {
      deps.log?.(`inbound error: ${(err as Error).message}`);
      reply = "Sorry, something went wrong writing that post. Please try again in a minute.";
    }
    return { status: 200, contentType: "text/xml; charset=utf-8", body: twiml(reply) };
  }

  if (path.endsWith("/cron/auto-post")) {
    if (req.method !== "POST" && req.method !== "GET") return text(405, "Method Not Allowed");
    const deps = await getDeps();
    if (!deps.cronSecret) return text(503, "CRON_SECRET not configured");
    if (!cronAuthorized(req, deps.cronSecret)) return text(401, "Unauthorized");
    const results = await runAutoPost(deps);
    return {
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ posted: results.filter((r) => r.ok).length, results }),
    };
  }

  return text(404, "Not Found");
}

// ------------------------------------------------------------ Node adapter

type ReqWithBody = IncomingMessage & { body?: unknown };

function nodeHeader(req: IncomingMessage) {
  return (name: string) => {
    const v = req.headers[name.toLowerCase()];
    return Array.isArray(v) ? v[0] : v;
  };
}

async function readNodeBody(req: ReqWithBody): Promise<string> {
  // Vercel's Node runtime (and some frameworks) pre-parse the body.
  if (typeof req.body === "string") return req.body;
  if (Buffer.isBuffer(req.body)) return req.body.toString("utf8");
  if (req.body && typeof req.body === "object") return new URLSearchParams(req.body as Record<string, string>).toString();
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += (chunk as Buffer).length;
    if (size > 1_000_000) throw new Error("Body too large");
    chunks.push(chunk as Buffer);
  }
  return Buffer.concat(chunks).toString("utf8");
}

export type NodeHandler = (req: IncomingMessage, res: ServerResponse) => Promise<void>;

/** Node (req, res) handler for node:http and Vercel Node functions. */
export function createSmsHandler(source: DepsSource): NodeHandler {
  const getDeps = depsGetter(source);
  return async (req, res) => {
    try {
      const needsBody = req.method === "POST";
      const response = await routeSmsRequest(
        { method: req.method ?? "GET", path: req.url ?? "/", header: nodeHeader(req), body: needsBody ? await readNodeBody(req as ReqWithBody) : "" },
        getDeps,
      );
      res.statusCode = response.status;
      res.setHeader("content-type", response.contentType);
      res.end(response.body);
    } catch (err) {
      console.error(err);
      if (!res.headersSent) {
        res.statusCode = 500;
        res.end("Internal Server Error");
      }
    }
  };
}

// ------------------------------------------------------------- Web adapter

export type WebHandler = (request: Request) => Promise<Response>;

/** Fetch-API handler (Next.js route handlers, Hono, Bun, Deno...). Reads the raw body itself. */
export function createSmsWebHandler(source: DepsSource): WebHandler {
  const getDeps = depsGetter(source);
  return async (request) => {
    try {
      const url = new URL(request.url);
      const response = await routeSmsRequest(
        {
          method: request.method,
          path: `${url.pathname}${url.search}`,
          header: (name) => request.headers.get(name) ?? undefined,
          body: request.method === "POST" ? await request.text() : "",
          origin: url.origin,
        },
        getDeps,
      );
      return new Response(response.body, { status: response.status, headers: { "content-type": response.contentType } });
    } catch (err) {
      console.error(err);
      return new Response("Internal Server Error", { status: 500 });
    }
  };
}
