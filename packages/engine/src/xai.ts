import type { FetchLike, PostContent } from "./types.js";

export const DEFAULT_XAI_BASE_URL = "https://api.x.ai/v1";
export const DEFAULT_XAI_MODEL = "grok-4";

/** Options shared by every call that reaches the xAI (Grok) API. */
export interface XaiOptions {
  /** Defaults to process.env.XAI_API_KEY. */
  apiKey?: string;
  /** Defaults to process.env.XAI_MODEL, then "grok-4". */
  model?: string;
  /** Defaults to process.env.XAI_BASE_URL, then https://api.x.ai/v1. */
  baseUrl?: string;
  /** Injected for tests; defaults to globalThis.fetch. */
  fetch?: FetchLike;
  /** Request timeout in ms (default 60s). */
  timeoutMs?: number;
}

export type ChatContentPart =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string; detail?: "low" | "high" | "auto" } };

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string | ChatContentPart[];
}

export class XaiError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "XaiError";
  }
}

function env(name: string): string | undefined {
  const value = typeof process !== "undefined" ? process.env[name] : undefined;
  return value && value.trim() !== "" ? value : undefined;
}

export function resolveXaiConfig(opts: XaiOptions = {}) {
  return {
    apiKey: opts.apiKey ?? env("XAI_API_KEY"),
    model: opts.model ?? env("XAI_MODEL") ?? DEFAULT_XAI_MODEL,
    baseUrl: (opts.baseUrl ?? env("XAI_BASE_URL") ?? DEFAULT_XAI_BASE_URL).replace(/\/+$/, ""),
    fetch: opts.fetch ?? (globalThis.fetch as FetchLike | undefined),
    timeoutMs: opts.timeoutMs ?? 60_000,
  };
}

/** True when an API key is available (explicitly or via XAI_API_KEY). */
export function hasXaiKey(opts: XaiOptions = {}): boolean {
  return Boolean(resolveXaiConfig(opts).apiKey);
}

/**
 * Calls the OpenAI-compatible chat completions endpoint and returns the
 * assistant message text. JSON mode is requested so the reply parses.
 */
export async function chatJson(messages: ChatMessage[], opts: XaiOptions = {}): Promise<string> {
  const cfg = resolveXaiConfig(opts);
  if (!cfg.apiKey) {
    throw new XaiError("XAI_API_KEY is not set. Get a key at https://console.x.ai and set XAI_API_KEY.");
  }
  if (!cfg.fetch) throw new XaiError("No fetch implementation available (Node 20+ required).");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), cfg.timeoutMs);
  let res: Response;
  try {
    res = await cfg.fetch(`${cfg.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${cfg.apiKey}`,
      },
      body: JSON.stringify({
        model: cfg.model,
        messages,
        temperature: 0.7,
        response_format: { type: "json_object" },
      }),
      signal: controller.signal,
    });
  } catch (err) {
    throw new XaiError(`xAI request failed: ${(err as Error).message}`);
  } finally {
    clearTimeout(timer);
  }

  const raw = await res.text();
  if (!res.ok) {
    throw new XaiError(`xAI API returned ${res.status}: ${raw.slice(0, 500)}`, res.status);
  }
  let data: { choices?: Array<{ message?: { content?: string | null } }> };
  try {
    data = JSON.parse(raw);
  } catch {
    throw new XaiError("xAI API returned a non-JSON response.");
  }
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new XaiError("xAI API returned no message content.");
  return content;
}

/** Extracts and validates a PostContent object from model output. */
export function parsePostContent(text: string): PostContent {
  const cleaned = text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```\s*$/, "")
    .trim();
  let obj: unknown;
  try {
    obj = JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start === -1 || end <= start) throw new XaiError("Model output did not contain JSON.");
    try {
      obj = JSON.parse(cleaned.slice(start, end + 1));
    } catch {
      throw new XaiError("Model output contained invalid JSON.");
    }
  }
  const o = (obj ?? {}) as Record<string, unknown>;
  const headline = typeof o.headline === "string" ? o.headline.trim() : "";
  const body = typeof o.body === "string" ? o.body.trim() : "";
  const cta = typeof o.cta === "string" ? o.cta.trim() : "";
  let hashtags: string[] = [];
  if (Array.isArray(o.hashtags)) {
    hashtags = o.hashtags.filter((h): h is string => typeof h === "string");
  } else if (typeof o.hashtags === "string") {
    hashtags = o.hashtags.split(/[\s,]+/);
  }
  if (!headline || !body) throw new XaiError("Model output is missing a headline or body.");
  return { headline, body, hashtags: normalizeHashtags(hashtags), cta };
}

/** "#Lawn Care" -> "#LawnCare"; dedupes and caps at 8. */
export function normalizeHashtags(tags: string[]): string[] {
  const out: string[] = [];
  for (const tag of tags) {
    const cleaned = tag.replace(/^#+/, "").replace(/[^\p{L}\p{N}_]+/gu, "");
    if (!cleaned) continue;
    const withHash = `#${cleaned}`;
    if (!out.some((t) => t.toLowerCase() === withHash.toLowerCase())) out.push(withHash);
  }
  return out.slice(0, 8);
}
