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

type ReqWithBody = IncomingMessage & { body?: unknown };

async function readBody(req: ReqWithBody): Promise<string> {
  // Vercel (and some frameworks) pre-parse the body.
  if (typeof req.body === "string") return req.body;
  if (Buffer.isBuffer(req.body)) return req.body.toString("utf8");
  if (req.body && typeof req.body === "object") {
    return new URLSearchParams(req.body as Record<string, string>).toString();
  }
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += (chunk as Buffer).length;
    if (size > 1_000_000) throw new Error("Body too large");
    chunks.push(chunk as Buffer);
  }
  return Buffer.concat(chunks).toString("utf8");
}

function send(res: ServerResponse, status: number, body: string, type = "text/plain; charset=utf-8") {
  res.statusCode = status;
  res.setHeader("content-type", type);
  res.end(body);
}

function header(req: IncomingMessage, name: string): string | undefined {
  const v = req.headers[name.toLowerCase()];
  return Array.isArray(v) ? v[0] : v;
}

/** The URL Twilio signed: PUBLIC_BASE_URL + path, or rebuilt from proxy headers. */
export function requestUrl(req: IncomingMessage, publicBaseUrl?: string): string {
  const path = req.url ?? "/";
  if (publicBaseUrl) return `${publicBaseUrl.replace(/\/+$/, "")}${path}`;
  const proto = header(req, "x-forwarded-proto")?.split(",")[0]?.trim() ?? "http";
  const host = header(req, "x-forwarded-host") ?? header(req, "host") ?? "localhost";
  return `${proto}://${host}${path}`;
}

function cronAuthorized(req: IncomingMessage, secret: string | undefined): boolean {
  if (!secret) return false;
  const auth = header(req, "authorization");
  const provided = auth?.startsWith("Bearer ") ? auth.slice(7) : header(req, "x-cron-secret");
  return Boolean(provided) && safeEqual(provided!, secret);
}

export type NodeHandler = (req: IncomingMessage, res: ServerResponse) => Promise<void>;

/**
 * Node (req, res) handler: POST /twilio/inbound, POST|GET /cron/auto-post, GET /health.
 * Paths match by suffix, so it also works mounted under /api on Vercel.
 */
export function createSmsHandler(depsOrFactory: SmsAppDeps | (() => Promise<SmsAppDeps>)): NodeHandler {
  let depsPromise: Promise<SmsAppDeps> | undefined;
  const getDeps = () => (depsPromise ??= typeof depsOrFactory === "function" ? depsOrFactory() : Promise.resolve(depsOrFactory));

  return async (req, res) => {
    const path = (req.url ?? "/").split("?")[0]!.replace(/\/+$/, "");
    try {
      if (path.endsWith("/health") || path === "") {
        return send(res, 200, "ok");
      }

      if (path.endsWith("/twilio/inbound")) {
        if (req.method !== "POST") return send(res, 405, "Method Not Allowed");
        const deps = await getDeps();
        const raw = await readBody(req as ReqWithBody);
        const params = Object.fromEntries(new URLSearchParams(raw)) as Record<string, string>;
        if (!deps.skipSignature) {
          if (!deps.twilioAuthToken) {
            deps.log?.("TWILIO_AUTH_TOKEN is not set; rejecting webhook (set TWILIO_SKIP_SIGNATURE=1 for local dev).");
            return send(res, 500, "Twilio auth token not configured");
          }
          const ok = validateTwilioSignature(deps.twilioAuthToken, header(req, "x-twilio-signature"), requestUrl(req, deps.publicBaseUrl), params);
          if (!ok) return send(res, 403, "Invalid Twilio signature");
        }
        let reply: string;
        try {
          reply = await handleInboundSms(params as InboundSms, deps);
        } catch (err) {
          deps.log?.(`inbound error: ${(err as Error).message}`);
          reply = "Sorry, something went wrong writing that post. Please try again in a minute.";
        }
        return send(res, 200, twiml(reply), "text/xml; charset=utf-8");
      }

      if (path.endsWith("/cron/auto-post")) {
        if (req.method !== "POST" && req.method !== "GET") return send(res, 405, "Method Not Allowed");
        const deps = await getDeps();
        if (!deps.cronSecret) return send(res, 503, "CRON_SECRET not configured");
        if (!cronAuthorized(req, deps.cronSecret)) return send(res, 401, "Unauthorized");
        const results = await runAutoPost(deps);
        return send(res, 200, JSON.stringify({ posted: results.filter((r) => r.ok).length, results }), "application/json");
      }

      return send(res, 404, "Not Found");
    } catch (err) {
      console.error(err);
      if (!res.headersSent) send(res, 500, "Internal Server Error");
    }
  };
}

