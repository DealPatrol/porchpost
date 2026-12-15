import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import type { Draft, DraftSource, DraftStatus, PostContent } from "./types.js";
import { randomId } from "./util.js";

/** Drafts auto-publish this long after the last owner interaction. */
export const AUTO_POST_AFTER_MS = 24 * 60 * 60 * 1000;

export interface NewDraft {
  content: PostContent;
  source: DraftSource;
  ownerPhone?: string;
  businessId?: string;
  photoUrl?: string;
  status?: DraftStatus;
}

export interface DraftFilter {
  status?: DraftStatus | DraftStatus[];
  ownerPhone?: string;
  businessId?: string;
}

/** Async so it can be backed by a database later. */
export interface DraftStore {
  create(input: NewDraft, now?: Date): Promise<Draft>;
  get(id: string): Promise<Draft | undefined>;
  update(id: string, patch: Partial<Omit<Draft, "id" | "createdAt">>, now?: Date): Promise<Draft>;
  list(filter?: DraftFilter): Promise<Draft[]>;
  /** Most recently updated pending draft for an owner. */
  latestPending(ownerPhone: string): Promise<Draft | undefined>;
}

function matches(d: Draft, f: DraftFilter): boolean {
  if (f.status) {
    const statuses = Array.isArray(f.status) ? f.status : [f.status];
    if (!statuses.includes(d.status)) return false;
  }
  if (f.ownerPhone && d.ownerPhone !== f.ownerPhone) return false;
  if (f.businessId && d.businessId !== f.businessId) return false;
  return true;
}

const clone = <T>(v: T): T => structuredClone(v);

export class MemoryDraftStore implements DraftStore {
  protected drafts = new Map<string, Draft>();

  constructor(initial: Draft[] = []) {
    for (const d of initial) this.drafts.set(d.id, clone(d));
  }

  async create(input: NewDraft, now = new Date()): Promise<Draft> {
    const ts = now.toISOString();
    const draft: Draft = {
      id: randomId(),
      status: input.status ?? "pending",
      source: input.source,
      content: clone(input.content),
      ownerPhone: input.ownerPhone,
      businessId: input.businessId,
      photoUrl: input.photoUrl,
      createdAt: ts,
      updatedAt: ts,
      revisions: 0,
    };
    this.drafts.set(draft.id, draft);
    await this.persist();
    return clone(draft);
  }

  async get(id: string): Promise<Draft | undefined> {
    const d = this.drafts.get(id);
    return d ? clone(d) : undefined;
  }

  async update(id: string, patch: Partial<Omit<Draft, "id" | "createdAt">>, now = new Date()): Promise<Draft> {
    const existing = this.drafts.get(id);
    if (!existing) throw new Error(`Draft not found: ${id}`);
    const updated: Draft = { ...existing, ...clone(patch), id, createdAt: existing.createdAt, updatedAt: patch.updatedAt ?? now.toISOString() };
    this.drafts.set(id, updated);
    await this.persist();
    return clone(updated);
  }

  async list(filter: DraftFilter = {}): Promise<Draft[]> {
    return [...this.drafts.values()]
      .filter((d) => matches(d, filter))
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .map(clone);
  }

  async latestPending(ownerPhone: string): Promise<Draft | undefined> {
    const pending = await this.list({ status: "pending", ownerPhone });
    return pending.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
  }

  /** Hook for subclasses that persist. */
  protected async persist(): Promise<void> {}
}

/**
 * Draft store persisted to a JSON file. Fine for a single self-hosted
 * process; use a database-backed DraftStore for serverless/multi-instance.
 */
export class JsonFileDraftStore extends MemoryDraftStore {
  private loaded = false;
  private writing: Promise<void> = Promise.resolve();

  constructor(readonly path: string) {
    super();
  }

  static async open(path: string): Promise<JsonFileDraftStore> {
    const store = new JsonFileDraftStore(path);
    await store.load();
    return store;
  }

  async load(): Promise<void> {
    try {
      const raw = await readFile(this.path, "utf8");
      const parsed = JSON.parse(raw) as { drafts?: Draft[] } | Draft[];
      const drafts = Array.isArray(parsed) ? parsed : (parsed.drafts ?? []);
      this.drafts = new Map(drafts.map((d) => [d.id, d]));
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err;
      this.drafts = new Map();
    }
    this.loaded = true;
  }

  private async ensureLoaded() {
    if (!this.loaded) await this.load();
  }

  override async create(input: NewDraft, now?: Date) {
    await this.ensureLoaded();
    return super.create(input, now);
  }
  override async get(id: string) {
    await this.ensureLoaded();
    return super.get(id);
  }
  override async update(id: string, patch: Partial<Omit<Draft, "id" | "createdAt">>, now?: Date) {
    await this.ensureLoaded();
    return super.update(id, patch, now);
  }
  override async list(filter?: DraftFilter) {
    await this.ensureLoaded();
    return super.list(filter);
  }

  protected override async persist(): Promise<void> {
    const data = JSON.stringify({ version: 1, drafts: [...this.drafts.values()] }, null, 2);
    // Serialize writes; write to a temp file then rename for atomicity.
    this.writing = this.writing.then(async () => {
      await mkdir(dirname(this.path), { recursive: true });
      const tmp = `${this.path}.${process.pid}.tmp`;
      await writeFile(tmp, data, "utf8");
      await rename(tmp, this.path);
    });
    await this.writing;
  }
}

/**
 * Pending drafts with no owner activity for `maxAgeMs` (default 24h).
 * Measured from `updatedAt`, so an edit restarts the clock.
 */
export async function dueDrafts(
  source: DraftStore | Draft[],
  now = new Date(),
  maxAgeMs = AUTO_POST_AFTER_MS,
): Promise<Draft[]> {
  const drafts = Array.isArray(source) ? source : await source.list({ status: "pending" });
  const cutoff = now.getTime() - maxAgeMs;
  return drafts.filter((d) => d.status === "pending" && Date.parse(d.updatedAt) <= cutoff);
}

export interface AutoPostResult {
  draftId: string;
  ok: boolean;
  externalId?: string;
  error?: string;
}

/**
 * Publishes every due draft with `publish` and marks it posted. Failures are
 * recorded on the draft (which stays pending so the next run retries).
 */
export async function autoPostDue(
  store: DraftStore,
  publish: (draft: Draft) => Promise<{ id?: string } | void>,
  opts: { now?: Date; maxAgeMs?: number } = {},
): Promise<AutoPostResult[]> {
  const now = opts.now ?? new Date();
  const due = await dueDrafts(store, now, opts.maxAgeMs);
  const results: AutoPostResult[] = [];
  for (const draft of due) {
    try {
      const res = await publish(draft);
      const externalId = res && res.id ? res.id : undefined;
      await store.update(
        draft.id,
        { status: "posted", postedAt: now.toISOString(), externalId, error: undefined, updatedAt: draft.updatedAt },
        now,
      );
      results.push({ draftId: draft.id, ok: true, externalId });
    } catch (err) {
      const error = (err as Error).message;
      // Keep updatedAt so it remains due and is retried next run.
      await store.update(draft.id, { error, updatedAt: draft.updatedAt }, now);
      results.push({ draftId: draft.id, ok: false, error });
    }
  }
  return results;
}
