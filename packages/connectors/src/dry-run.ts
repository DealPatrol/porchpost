import type { PostingConnector, PublishOptions, PublishResult, SocialPost } from "./types.js";

export interface DryRunRecord {
  action: "publish" | "schedule";
  post: SocialPost;
  when?: string;
  profileIds?: string[];
}

/** Records what would have been posted. Used by default so nothing goes live by accident. */
export class DryRunConnector implements PostingConnector {
  readonly name = "dry-run";
  readonly records: DryRunRecord[] = [];
  private counter = 0;

  async publish(post: SocialPost, opts: PublishOptions = {}): Promise<PublishResult> {
    this.records.push({ action: "publish", post, profileIds: opts.profileIds });
    const id = `dryrun_${++this.counter}`;
    return { id, ids: [id], connector: this.name, status: "dry-run" };
  }

  async schedule(post: SocialPost, when: Date, opts: PublishOptions = {}): Promise<PublishResult> {
    this.records.push({ action: "schedule", post, when: when.toISOString(), profileIds: opts.profileIds });
    const id = `dryrun_${++this.counter}`;
    return { id, ids: [id], connector: this.name, status: "dry-run", scheduledAt: when.toISOString() };
  }
}
