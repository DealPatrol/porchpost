import { ConnectorError, type FetchLike, type PostingConnector, type PublishOptions, type PublishResult, type SocialPost } from "./types.js";

export const BUFFER_API_BASE = "https://api.bufferapp.com/1";

export interface BufferConnectorOptions {
  /** Defaults to process.env.BUFFER_ACCESS_TOKEN. */
  accessToken?: string;
  /** Default profile ids used when publish/schedule get none. Defaults to BUFFER_PROFILE_IDS (comma-separated). */
  profileIds?: string[];
  /** Injected for tests; defaults to globalThis.fetch. */
  fetch?: FetchLike;
  baseUrl?: string;
  /** Ask Buffer to shorten links (default false). */
  shorten?: boolean;
}

export interface BufferProfile {
  id: string;
  service: string;
  formatted_username?: string;
  service_username?: string;
  [key: string]: unknown;
}

interface BufferUpdate {
  id: string;
  [key: string]: unknown;
}

function envList(name: string): string[] {
  return (process.env[name] ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Buffer REST API (v1) connector: POST /updates/create.json.
 * Docs: https://buffer.com/developers/api/updates
 */
export class BufferConnector implements PostingConnector {
  readonly name = "buffer";
  private readonly accessToken: string;
  private readonly defaultProfileIds: string[];
  private readonly fetchImpl: FetchLike;
  private readonly baseUrl: string;
  private readonly shorten: boolean;

  constructor(opts: BufferConnectorOptions = {}) {
    const token = opts.accessToken ?? process.env.BUFFER_ACCESS_TOKEN ?? "";
    if (!token.trim()) {
      throw new ConnectorError("BUFFER_ACCESS_TOKEN is not set. Create a token in your Buffer developer settings.", "buffer");
    }
    const fetchImpl = opts.fetch ?? (globalThis.fetch as FetchLike | undefined);
    if (!fetchImpl) throw new ConnectorError("No fetch implementation available (Node 20+ required).", "buffer");
    this.accessToken = token.trim();
    this.defaultProfileIds = opts.profileIds ?? envList("BUFFER_PROFILE_IDS");
    this.fetchImpl = fetchImpl;
    this.baseUrl = (opts.baseUrl ?? BUFFER_API_BASE).replace(/\/+$/, "");
    this.shorten = opts.shorten ?? false;
  }

  /** Lists the social profiles connected to the Buffer account. */
  async listProfiles(): Promise<BufferProfile[]> {
    const url = `${this.baseUrl}/profiles.json?access_token=${encodeURIComponent(this.accessToken)}`;
    const data = await this.request<BufferProfile[]>(url, { method: "GET" });
    return data;
  }

  async publish(post: SocialPost, opts: PublishOptions = {}): Promise<PublishResult> {
    return this.createUpdate(post, { now: true }, opts);
  }

  async schedule(post: SocialPost, when: Date, opts: PublishOptions = {}): Promise<PublishResult> {
    if (!(when instanceof Date) || Number.isNaN(when.getTime())) {
      throw new ConnectorError("schedule() needs a valid Date.", "buffer");
    }
    return this.createUpdate(post, { scheduledAt: when }, opts);
  }

  private async createUpdate(post: SocialPost, timing: { now?: boolean; scheduledAt?: Date }, opts: PublishOptions): Promise<PublishResult> {
    const profileIds = opts.profileIds?.length ? opts.profileIds : this.defaultProfileIds;
    if (!profileIds.length) {
      throw new ConnectorError("No Buffer profile ids given. Pass profileIds or set BUFFER_PROFILE_IDS.", "buffer");
    }
    if (!post.text?.trim()) throw new ConnectorError("Post text is empty.", "buffer");

    const form = new URLSearchParams();
    form.set("access_token", this.accessToken);
    for (const id of profileIds) form.append("profile_ids[]", id);
    form.set("text", post.text);
    form.set("shorten", String(this.shorten));
    if (timing.now) form.set("now", "true");
    if (timing.scheduledAt) form.set("scheduled_at", timing.scheduledAt.toISOString());
    if (post.photoUrl) {
      form.set("media[photo]", post.photoUrl);
      form.set("media[thumbnail]", post.photoUrl);
    } else if (post.link) {
      form.set("media[link]", post.link);
    }

    const data = await this.request<{ success?: boolean; updates?: BufferUpdate[]; message?: string }>(
      `${this.baseUrl}/updates/create.json`,
      {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: form.toString(),
      },
    );
    if (data.success === false) {
      throw new ConnectorError(`Buffer rejected the update: ${data.message ?? "unknown error"}`, "buffer", undefined, data);
    }
    const ids = (data.updates ?? []).map((u) => u.id).filter(Boolean);
    if (!ids.length) throw new ConnectorError("Buffer returned no update ids.", "buffer", undefined, data);
    return {
      id: ids[0]!,
      ids,
      connector: this.name,
      status: timing.now ? "published" : "scheduled",
      scheduledAt: timing.scheduledAt?.toISOString(),
      raw: data,
    };
  }

  private async request<T>(url: string, init: RequestInit): Promise<T> {
    let res: Response;
    try {
      res = await this.fetchImpl(url, init);
    } catch (err) {
      throw new ConnectorError(`Buffer request failed: ${(err as Error).message}`, "buffer");
    }
    const text = await res.text();
    let body: unknown;
    try {
      body = text ? JSON.parse(text) : {};
    } catch {
      body = text;
    }
    if (!res.ok) {
      const msg =
        body && typeof body === "object"
          ? ((body as { message?: string; error?: string }).message ?? (body as { error?: string }).error)
          : undefined;
      throw new ConnectorError(`Buffer API returned ${res.status}: ${msg ?? String(text).slice(0, 300)}`, "buffer", res.status, body);
    }
    return body as T;
  }
}
