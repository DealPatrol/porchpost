import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { JsonFileDraftStore, PostgresDraftStore, draftStoreFromEnv, dueDrafts, rowToDraft, type SqlQuery } from "./index.js";

const content = { headline: "H", body: "B", hashtags: ["#Town"], cta: "C" };

describe("PostgresDraftStore (fake SQL)", () => {
  it("inserts with parameters and maps rows back", async () => {
    const calls: Array<{ text: string; params: unknown[] }> = [];
    const query: SqlQuery = async (text, params = []) => {
      calls.push({ text, params });
      if (text.startsWith("INSERT")) {
        return [
          {
            id: params[0], status: params[1], source: params[2], content: JSON.parse(params[3] as string),
            owner_phone: params[4], business_id: params[5], photo_url: params[6], revisions: params[7],
            created_at: new Date(params[8] as string), updated_at: new Date(params[9] as string),
            scheduled_at: null, posted_at: null, external_id: null, error: null,
          },
        ];
      }
      return [];
    };
    const store = new PostgresDraftStore(query);
    const d = await store.create({ content, source: "photo", ownerPhone: "+15125550100" }, new Date("2026-01-01T00:00:00Z"));
    assert.equal(d.status, "pending");
    assert.equal(d.ownerPhone, "+15125550100");
    assert.equal(d.createdAt, "2026-01-01T00:00:00.000Z");
    assert.equal("businessId" in d, false);
    assert.match(calls[0]!.text, /^INSERT INTO drafts/);
    assert.equal(calls[0]!.params.length, 14);

    await store.list({ status: ["pending", "approved"], ownerPhone: "+1" });
    assert.match(calls[1]!.text, /status = ANY\(\$1::text\[\]\) AND owner_phone = \$2/);
    assert.deepEqual(calls[1]!.params, [["pending", "approved"], "+1"]);
  });

  it("maps string timestamps and json content", () => {
    const d = rowToDraft({
      id: "x", status: "posted", source: "review", content: JSON.stringify(content), revisions: "2",
      created_at: "2026-01-01 00:00:00+00", updated_at: "2026-01-02T00:00:00Z", posted_at: "2026-01-02T00:00:00Z", external_id: "buf",
    });
    assert.deepEqual(d.content, content);
    assert.equal(d.revisions, 2);
    assert.equal(d.postedAt, "2026-01-02T00:00:00.000Z");
    assert.equal(d.externalId, "buf");
  });

  it("selection rule: DATABASE_URL -> Postgres, otherwise JSON file", async () => {
    assert.ok((await draftStoreFromEnv({ DATABASE_URL: "postgres://u:p@example.invalid/db" })) instanceof PostgresDraftStore);
    assert.ok((await draftStoreFromEnv({ PORCHPOST_DATA_FILE: "/nonexistent-dir/drafts.json" })) instanceof JsonFileDraftStore);
  });
});

// Runs only when a migrated test database is provided, e.g.
// PORCHPOST_TEST_DATABASE_URL=postgres://postgres@127.0.0.1:5432/porchpost_test npm test -w @porchpost/engine
const testUrl = process.env.PORCHPOST_TEST_DATABASE_URL;
describe("PostgresDraftStore (real Postgres)", { skip: testUrl ? false : "PORCHPOST_TEST_DATABASE_URL not set" }, () => {
  it("round-trips drafts and finds due ones", async () => {
    const pg = (await import("pg")).default;
    const pool = new pg.Pool({ connectionString: testUrl });
    const query: SqlQuery = async (text, params) => (await pool.query(text, params as unknown[])).rows;
    try {
      await query("DELETE FROM drafts WHERE owner_phone = $1", ["+19995550000"]);
      const store = new PostgresDraftStore(query);
      const a = await store.create({ content, source: "photo", ownerPhone: "+19995550000", photoUrl: "https://x/1.jpg" }, new Date("2026-01-01T00:00:00Z"));
      const b = await store.create({ content, source: "photo", ownerPhone: "+19995550000" }, new Date("2026-01-01T06:00:00Z"));
      assert.equal((await store.latestPending("+19995550000"))?.id, b.id);

      const updated = await store.update(b.id, { content: { ...content, body: "edited" }, revisions: 1, error: "oops" }, new Date("2026-01-01T07:00:00Z"));
      assert.equal(updated.content.body, "edited");
      assert.equal(updated.updatedAt, "2026-01-01T07:00:00.000Z");
      assert.equal(updated.error, "oops");
      const cleared = await store.update(b.id, { error: undefined });
      assert.equal(cleared.error, undefined);

      const due = await dueDrafts(store, new Date("2026-01-02T01:00:00Z"));
      assert.deepEqual(due.filter((d) => d.ownerPhone === "+19995550000").map((d) => d.id), [a.id]);

      await store.update(a.id, { status: "posted", postedAt: "2026-01-02T01:00:00.000Z", externalId: "buf_1" });
      const posted = await store.get(a.id);
      assert.equal(posted?.status, "posted");
      assert.equal(posted?.photoUrl, "https://x/1.jpg");
      assert.equal((await store.list({ status: "posted", ownerPhone: "+19995550000" })).length, 1);
    } finally {
      await query("DELETE FROM drafts WHERE owner_phone = $1", ["+19995550000"]).catch(() => {});
      await pool.end();
    }
  });
});
