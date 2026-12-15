import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it, mock } from "node:test";
import {
  JsonFileDraftStore,
  MemoryDraftStore,
  TEMPLATES,
  TRADES,
  autoPostDue,
  dueDrafts,
  formatPost,
  generatePost,
  parsePostContent,
  reviewToPost,
  reviseDraft,
  seasonForMonth,
  weeklyCalendar,
  type Business,
  type Draft,
} from "./index.js";

const biz: Business = {
  name: "Green Acres Lawn Co",
  trade: "lawn",
  town: "Round Rock",
  state: "TX",
  services: ["lawn mowing", "mulching", "aeration"],
  tone: "friendly",
};

function mockXai(content: unknown, status = 200) {
  return mock.fn(async (_url: string, _init?: RequestInit) =>
    new Response(
      status === 200
        ? JSON.stringify({ choices: [{ message: { content: typeof content === "string" ? content : JSON.stringify(content) } }] })
        : "boom",
      { status },
    ),
  );
}

const grokPost = {
  headline: "Round Rock backyard: overgrown to sharp",
  body: "Before: knee-high grass and buried beds. After: fresh mow, crisp edges and new mulch.",
  hashtags: ["#LawnCare", "Round Rock"],
  cta: "Text us for a free quote.",
};

describe("generatePost", () => {
  it("calls xAI chat completions with the photo and returns parsed JSON", async () => {
    const fetch = mockXai(grokPost);
    const post = await generatePost(
      { business: biz, photoUrl: "https://example.com/job.jpg", notes: "mulched 3 beds" },
      { apiKey: "test-key", model: "grok-test", fetch },
    );
    assert.equal(post.headline, grokPost.headline);
    assert.equal(post.cta, "Text us for a free quote.");
    assert.ok(post.hashtags.includes("#RoundRock"));
    assert.ok(post.hashtags.includes("#RoundRockLawnCare"));

    const [url, init] = fetch.mock.calls[0]!.arguments;
    assert.equal(url, "https://api.x.ai/v1/chat/completions");
    assert.equal((init!.headers as Record<string, string>).authorization, "Bearer test-key");
    const body = JSON.parse(init!.body as string);
    assert.equal(body.model, "grok-test");
    assert.deepEqual(body.response_format, { type: "json_object" });
    assert.match(body.messages[0].content, /Round Rock, TX/);
    assert.deepEqual(body.messages[1].content[1], { type: "image_url", image_url: { url: "https://example.com/job.jpg", detail: "high" } });
    assert.match(body.messages[1].content[0].text, /mulched 3 beds/);
  });

  it("uses XAI_MODEL from the environment", async () => {
    const prev = process.env.XAI_MODEL;
    process.env.XAI_MODEL = "grok-env-model";
    try {
      const fetch = mockXai(grokPost);
      await generatePost({ business: biz }, { apiKey: "k", fetch });
      assert.equal(JSON.parse(fetch.mock.calls[0]!.arguments[1]!.body as string).model, "grok-env-model");
    } finally {
      if (prev === undefined) delete process.env.XAI_MODEL;
      else process.env.XAI_MODEL = prev;
    }
  });

  it("throws a clear error without an API key", async () => {
    const prev = process.env.XAI_API_KEY;
    delete process.env.XAI_API_KEY;
    try {
      await assert.rejects(generatePost({ business: biz }, { fetch: mockXai(grokPost) }), /XAI_API_KEY/);
    } finally {
      if (prev !== undefined) process.env.XAI_API_KEY = prev;
    }
  });

  it("falls back to a template offline when asked", async () => {
    const fetch = mockXai(grokPost);
    const post = await generatePost({ business: biz, notes: "Edged the walkway" }, { apiKey: "", offlineFallback: true, fetch });
    assert.equal(fetch.mock.callCount(), 0);
    assert.match(post.headline, /Round Rock/);
    assert.match(post.body, /Edged the walkway\./);
  });

  it("surfaces API errors", async () => {
    await assert.rejects(generatePost({ business: biz }, { apiKey: "k", fetch: mockXai("", 500) }), /500/);
  });
});

describe("parsePostContent", () => {
  it("handles fenced JSON and string hashtags", () => {
    const p = parsePostContent('```json\n{"headline":"H","body":"B","hashtags":"#a, b","cta":"C"}\n```');
    assert.deepEqual(p, { headline: "H", body: "B", hashtags: ["#a", "#b"], cta: "C" });
  });
  it("rejects output missing fields", () => {
    assert.throws(() => parsePostContent('{"headline":"only"}'));
  });
});

describe("reviseDraft", () => {
  const draft: Draft = {
    id: "d1",
    status: "pending",
    source: "photo",
    content: { headline: "H", body: "B", hashtags: ["#RoundRock"], cta: "C" },
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    revisions: 0,
  };

  it("sends the edit request to Grok and bumps revisions", async () => {
    const fetch = mockXai({ ...grokPost, body: "Shorter body." });
    const revised = await reviseDraft(draft, "make it shorter", { apiKey: "k", fetch, business: biz, now: new Date("2026-01-02T00:00:00Z") });
    assert.equal(revised.content.body, "Shorter body.");
    assert.equal(revised.revisions, 1);
    assert.equal(revised.updatedAt, "2026-01-02T00:00:00.000Z");
    const body = JSON.parse(fetch.mock.calls[0]!.arguments[1]!.body as string);
    assert.match(body.messages[1].content, /make it shorter/);
  });

  it("uses edit text as the body offline", async () => {
    const revised = await reviseDraft(draft, "New body text", { apiKey: "", offlineFallback: true });
    assert.equal(revised.content.body, "New body text");
  });
});

describe("reviewToPost", () => {
  it("turns a 5-star review into a local post", () => {
    const post = reviewToPost({ author: "Maria Lopez", rating: 5, text: "Best lawn crew in town!" }, biz);
    assert.match(post.headline, /Maria/);
    assert.match(post.headline, /Round Rock/);
    assert.match(post.body, /"Best lawn crew in town!"/);
    assert.ok(post.hashtags.includes("#5StarReview"));
    assert.match(post.cta, /Round Rock, TX/);
  });
  it("rejects reviews under 5 stars", () => {
    assert.throws(() => reviewToPost({ author: "Bob", rating: 4, text: "ok" }, biz), /threshold/);
  });
});

describe("weeklyCalendar", () => {
  it("has templates for every trade and season", () => {
    for (const trade of TRADES) {
      for (const season of ["winter", "spring", "summer", "fall", "evergreen"] as const) {
        assert.ok(TEMPLATES[trade][season].length > 0, `${trade}/${season}`);
      }
    }
  });

  it("returns 7 consecutive days with unique themes and filled placeholders", () => {
    for (const trade of TRADES) {
      const week = weeklyCalendar({ ...biz, trade }, "2026-07-06");
      assert.deepEqual(
        week.map((w) => w.date),
        ["2026-07-06", "2026-07-07", "2026-07-08", "2026-07-09", "2026-07-10", "2026-07-11", "2026-07-12"],
      );
      assert.equal(new Set(week.map((w) => w.theme)).size, 7);
      for (const item of week) assert.doesNotMatch(formatPost(item.content), /\{(town|name|state|service)\}/);
    }
  });

  it("is seasonal", () => {
    assert.equal(seasonForMonth(0), "winter");
    assert.equal(seasonForMonth(3), "spring");
    assert.equal(seasonForMonth(6), "summer");
    assert.equal(seasonForMonth(9), "fall");
    const fallThemes = weeklyCalendar(biz, "2026-10-05").map((w) => w.theme);
    assert.ok(fallThemes.includes("aeration"));
    assert.ok(!fallThemes.includes("watering"));
  });
});

describe("draft store", () => {
  const content = { headline: "H", body: "B", hashtags: [], cta: "" };

  it("tracks latest pending draft per owner", async () => {
    const store = new MemoryDraftStore();
    await store.create({ content, source: "photo", ownerPhone: "+1555" }, new Date("2026-01-01T00:00:00Z"));
    const second = await store.create({ content, source: "photo", ownerPhone: "+1555" }, new Date("2026-01-01T01:00:00Z"));
    await store.create({ content, source: "photo", ownerPhone: "+1999" }, new Date("2026-01-01T02:00:00Z"));
    assert.equal((await store.latestPending("+1555"))?.id, second.id);
    await store.update(second.id, { status: "posted" });
    assert.notEqual((await store.latestPending("+1555"))?.id, second.id);
  });

  it("finds drafts due for auto-post after 24h and publishes them", async () => {
    const store = new MemoryDraftStore();
    const old = await store.create({ content, source: "photo" }, new Date("2026-01-01T00:00:00Z"));
    await store.create({ content, source: "photo" }, new Date("2026-01-01T12:00:00Z"));
    const now = new Date("2026-01-02T01:00:00Z");
    assert.deepEqual((await dueDrafts(store, now)).map((d) => d.id), [old.id]);

    const publish = mock.fn(async (_d: Draft) => ({ id: "buf_1" }));
    const results = await autoPostDue(store, publish, { now });
    assert.deepEqual(results, [{ draftId: old.id, ok: true, externalId: "buf_1" }]);
    const posted = await store.get(old.id);
    assert.equal(posted?.status, "posted");
    assert.equal(posted?.externalId, "buf_1");
    assert.deepEqual(await dueDrafts(store, now), []);
  });

  it("keeps failed auto-posts pending with the error", async () => {
    const store = new MemoryDraftStore();
    const d = await store.create({ content, source: "photo" }, new Date("2026-01-01T00:00:00Z"));
    const now = new Date("2026-01-03T00:00:00Z");
    const results = await autoPostDue(store, async () => { throw new Error("buffer down"); }, { now });
    assert.equal(results[0]!.ok, false);
    assert.equal(results[0]!.error, "buffer down");
    assert.equal((await store.get(d.id))?.status, "pending");
    assert.equal((await dueDrafts(store, now)).length, 1);
  });

  it("persists to a JSON file", async () => {
    const dir = await mkdtemp(join(tmpdir(), "porchpost-"));
    try {
      const path = join(dir, "nested", "drafts.json");
      const store = await JsonFileDraftStore.open(path);
      const d = await store.create({ content, source: "review", ownerPhone: "+1555" });
      await store.update(d.id, { status: "approved" });
      const raw = JSON.parse(await readFile(path, "utf8"));
      assert.equal(raw.drafts[0].status, "approved");
      const reopened = await JsonFileDraftStore.open(path);
      assert.equal((await reopened.get(d.id))?.source, "review");
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
