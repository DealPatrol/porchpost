export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

/** A ready-to-publish social post. */
export interface SocialPost {
  /** Full post text (headline, body, CTA and hashtags already joined). */
  text: string;
  /** Public image URL to attach. */
  photoUrl?: string;
  /** Optional link to attach. */
  link?: string;
}

export interface PublishOptions {
  /** Connector-specific destination ids (Buffer profile ids, GBP location ids, FB page ids). */
  profileIds?: string[];
}

export interface PublishResult {
  /** Connector-side id of the created post (first one when there are several). */
  id: string;
  /** All created ids, one per destination. */
  ids: string[];
  connector: string;
  status: "published" | "scheduled" | "dry-run";
  scheduledAt?: string;
  raw?: unknown;
}

/** Every posting destination implements this. */
export interface PostingConnector {
  readonly name: string;
  /** Publish immediately. */
  publish(post: SocialPost, opts?: PublishOptions): Promise<PublishResult>;
  /** Schedule for a future time. */
  schedule(post: SocialPost, when: Date, opts?: PublishOptions): Promise<PublishResult>;
}

export class ConnectorError extends Error {
  constructor(
    message: string,
    readonly connector: string,
    readonly status?: number,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = "ConnectorError";
  }
}

export class NotImplementedError extends Error {
  constructor(readonly connector: string) {
    super(`${connector} connector is not implemented yet. Use the Buffer connector for now (or contribute one: https://github.com/DealPatrol/porchpost).`);
    this.name = "NotImplementedError";
  }
}
