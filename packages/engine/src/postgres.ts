import { join } from "node:path";
import { JsonFileDraftStore, type DraftFilter, type DraftStore, type NewDraft } from "./store.js";
import type { Draft, DraftSource, DraftStatus, PostContent } from "./types.js";
import { randomId } from "./util.js";

/** Runs one parameterized statement ($1, $2...) and returns the rows. */
export type SqlQuery = (text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>;

const clients = new Map<string, SqlQuery>();

/**
 * SQL client for DATABASE_URL using the Neon serverless HTTP driver, which
 * works in Vercel functions without connection pooling. Cached per URL.
 */
export function createSqlQuery(databaseUrl: string): SqlQuery {
  let client = clients.get(databaseUrl);
  if (!client) {
    let sql: Promise<{ query: (t: string, p?: unknown[]) => Promise<unknown> }> | undefined;
    client = async (text, params = []) => {
      sql ??= import("@neondatabase/serverless").then(({ neon }) => neon(databaseUrl));
      return (await (await sql).query(text, params)) as Record<string, unknown>[];
    };
    clients.set(databaseUrl, client);
  }
  return client;
}

const toIso = (v: unknown): string | undefined =>
  v === null || v === undefined ? undefined : (v instanceof Date ? v : new Date(String(v))).toISOString();
const orNull = <T>(v: T | undefined): T | null => (v === undefined ? null : v);
const str = (v: unknown): string | undefined => (v === null || v === undefined ? undefined : String(v));

/** Maps a `drafts` row to a Draft. */
export function rowToDraft(row: Record<string, unknown>): Draft {
  const content = typeof row.content === "string" ? (JSON.parse(row.content) as PostContent) : (row.content as PostContent);
  const draft: Draft = {
    id: String(row.id),
    status: row.status as DraftStatus,
    source: row.source as DraftSource,
    content,
    createdAt: toIso(row.created_at)!,
    updatedAt: toIso(row.updated_at)!,
    revisions: Number(row.revisions ?? 0),
  };
  const optional: Partial<Draft> = {
    ownerPhone: str(row.owner_phone),
    businessId: str(row.business_id),
    photoUrl: str(row.photo_url),
    scheduledAt: toIso(row.scheduled_at),
    postedAt: toIso(row.posted_at),
    externalId: str(row.external_id),
    error: str(row.error),
  };
  for (const [k, v] of Object.entries(optional)) if (v !== undefined) (draft as unknown as Record<string, unknown>)[k] = v;
  return draft;
}

const COLUMNS =
  "id, status, source, content, owner_phone, business_id, photo_url, revisions, created_at, updated_at, scheduled_at, posted_at, external_id, error";

/** DraftStore backed by the `drafts` table (see db/migrations). */
export class PostgresDraftStore implements DraftStore {
  constructor(private readonly query: SqlQuery) {}

  static fromUrl(databaseUrl: string): PostgresDraftStore {
    return new PostgresDraftStore(createSqlQuery(databaseUrl));
  }

  private values(d: Draft): unknown[] {
    return [
      d.id,
      d.status,
      d.source,
      JSON.stringify(d.content),
      orNull(d.ownerPhone),
      orNull(d.businessId),
      orNull(d.photoUrl),
      d.revisions,
      d.createdAt,
      d.updatedAt,
      orNull(d.scheduledAt),
      orNull(d.postedAt),
      orNull(d.externalId),
      orNull(d.error),
    ];
  }

  async create(input: NewDraft, now = new Date()): Promise<Draft> {
    const ts = now.toISOString();
    const draft: Draft = {
      id: randomId(),
      status: input.status ?? "pending",
      source: input.source,
      content: input.content,
      ownerPhone: input.ownerPhone,
      businessId: input.businessId,
      photoUrl: input.photoUrl,
      createdAt: ts,
      updatedAt: ts,
      revisions: 0,
    };
    const rows = await this.query(
      `INSERT INTO drafts (${COLUMNS}) VALUES ($1, $2, $3, $4::jsonb, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14) RETURNING ${COLUMNS}`,
      this.values(draft),
    );
    return rows[0] ? rowToDraft(rows[0]) : draft;
  }

  async get(id: string): Promise<Draft | undefined> {
    const rows = await this.query(`SELECT ${COLUMNS} FROM drafts WHERE id = $1`, [id]);
    return rows[0] ? rowToDraft(rows[0]) : undefined;
  }

  async update(id: string, patch: Partial<Omit<Draft, "id" | "createdAt">>, now = new Date()): Promise<Draft> {
    const existing = await this.get(id);
    if (!existing) throw new Error(`Draft not found: ${id}`);
    const merged: Draft = { ...existing, ...patch, id, createdAt: existing.createdAt, updatedAt: patch.updatedAt ?? now.toISOString() };
    const values = this.values(merged);
    values.splice(8, 1); // created_at never changes
    const rows = await this.query(
      `UPDATE drafts SET status = $2, source = $3, content = $4::jsonb, owner_phone = $5, business_id = $6, photo_url = $7,
         revisions = $8, updated_at = $9, scheduled_at = $10, posted_at = $11, external_id = $12, error = $13
       WHERE id = $1 RETURNING ${COLUMNS}`,
      values,
    );
    return rows[0] ? rowToDraft(rows[0]) : merged;
  }

  async list(filter: DraftFilter = {}): Promise<Draft[]> {
    const where: string[] = [];
    const params: unknown[] = [];
    if (filter.status) {
      params.push(Array.isArray(filter.status) ? filter.status : [filter.status]);
      where.push(`status = ANY($${params.length}::text[])`);
    }
    if (filter.ownerPhone) {
      params.push(filter.ownerPhone);
      where.push(`owner_phone = $${params.length}`);
    }
    if (filter.businessId) {
      params.push(filter.businessId);
      where.push(`business_id = $${params.length}`);
    }
    const rows = await this.query(
      `SELECT ${COLUMNS} FROM drafts${where.length ? ` WHERE ${where.join(" AND ")}` : ""} ORDER BY created_at ASC`,
      params,
    );
    return rows.map(rowToDraft);
  }

  async latestPending(ownerPhone: string): Promise<Draft | undefined> {
    const rows = await this.query(
      `SELECT ${COLUMNS} FROM drafts WHERE owner_phone = $1 AND status = 'pending' ORDER BY updated_at DESC LIMIT 1`,
      [ownerPhone],
    );
    return rows[0] ? rowToDraft(rows[0]) : undefined;
  }
}

/**
 * Picks the draft store: Postgres when DATABASE_URL is set, otherwise a JSON
 * file (PORCHPOST_DATA_FILE, or /tmp on Vercel, or ./.porchpost/drafts.json).
 */
export async function draftStoreFromEnv(env: Record<string, string | undefined> = process.env): Promise<DraftStore> {
  const url = env.DATABASE_URL?.trim();
  if (url) return PostgresDraftStore.fromUrl(url);
  const file =
    env.PORCHPOST_DATA_FILE ?? (env.VERCEL ? "/tmp/porchpost-drafts.json" : join(process.cwd(), ".porchpost", "drafts.json"));
  return JsonFileDraftStore.open(file);
}
