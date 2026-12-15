import assert from "node:assert/strict";
import { describe, it, mock } from "node:test";
import {
  BufferConnector,
  ConnectorError,
  DryRunConnector,
  FacebookConnector,
  GoogleBusinessProfileConnector,
  NotImplementedError,
  createConnector,
  isLive,
} from "./index.js";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

function mockFetch(body: unknown, status = 200) {
  return mock.fn(async (_url: string, _init?: RequestInit) => jsonResponse(body, status));
}

describe("BufferConnector", () => {
  it("publishes now with photo to every profile", async () => {
    const fetch = mockFetch({ success: true, buffer_count: 2, updates: [{ id: "u1" }, { id: "u2" }] });
    const buffer = new BufferConnector({ accessToken: "tok", fetch });
    const res = await buffer.publish({ text: "Hello Round Rock", photoUrl: "https://example.com/a.jpg" }, { profileIds: ["p1", "p2"] });
    assert.equal(res.id, "u1");
    assert.deepEqual(res.ids, ["u1", "u2"]);
    assert.equal(res.status, "published");
    assert.equal(res.connector, "buffer");

    const [url, init] = fetch.mock.calls[0]!.arguments;
    assert.equal(url, "https://api.bufferapp.com/1/updates/create.json");
    assert.equal(init!.method, "POST");
    const form = new URLSearchParams(init!.body as string);
    assert.equal(form.get("access_token"), "tok");
    assert.deepEqual(form.getAll("profile_ids[]"), ["p1", "p2"]);
    assert.equal(form.get("text"), "Hello Round Rock");
    assert.equal(form.get("now"), "true");
    assert.equal(form.get("media[photo]"), "https://example.com/a.jpg");
    assert.equal(form.get("scheduled_at"), null);
  });

  it("schedules with scheduled_at and default profile ids", async () => {
    const fetch = mockFetch({ success: true, updates: [{ id: "u9" }] });
    const buffer = new BufferConnector({ accessToken: "tok", fetch, profileIds: ["p9"] });
    const res = await buffer.schedule({ text: "Spring cleanup" }, new Date("2026-03-01T15:00:00Z"));
    assert.equal(res.id, "u9");
    assert.equal(res.status, "scheduled");
    assert.equal(res.scheduledAt, "2026-03-01T15:00:00.000Z");
    const form = new URLSearchParams(fetch.mock.calls[0]!.arguments[1]!.body as string);
    assert.equal(form.get("scheduled_at"), "2026-03-01T15:00:00.000Z");
    assert.equal(form.get("now"), null);
    assert.deepEqual(form.getAll("profile_ids[]"), ["p9"]);
  });

  it("raises ConnectorError on API errors", async () => {
    const buffer = new BufferConnector({ accessToken: "tok", fetch: mockFetch({ success: false, message: "Invalid profile", code: 1004 }, 400), profileIds: ["bad"] });
    await assert.rejects(buffer.publish({ text: "x" }), /400: Invalid profile/);
  });

  it("requires a token and profile ids", async () => {
    const prev = process.env.BUFFER_ACCESS_TOKEN;
    delete process.env.BUFFER_ACCESS_TOKEN;
    try {
      assert.throws(() => new BufferConnector({ fetch: mockFetch({}) }), /BUFFER_ACCESS_TOKEN/);
    } finally {
      if (prev !== undefined) process.env.BUFFER_ACCESS_TOKEN = prev;
    }
    const buffer = new BufferConnector({ accessToken: "t", fetch: mockFetch({}), profileIds: [] });
    await assert.rejects(buffer.publish({ text: "x" }), ConnectorError);
  });

  it("lists profiles", async () => {
    const fetch = mockFetch([{ id: "p1", service: "facebook" }]);
    const buffer = new BufferConnector({ accessToken: "a b", fetch });
    assert.deepEqual(await buffer.listProfiles(), [{ id: "p1", service: "facebook" }]);
    assert.equal(fetch.mock.calls[0]!.arguments[0], "https://api.bufferapp.com/1/profiles.json?access_token=a%20b");
  });
});

describe("stubs", () => {
  it("throw a clear not-implemented error", async () => {
    await assert.rejects(new GoogleBusinessProfileConnector().publish({ text: "x" }), NotImplementedError);
    await assert.rejects(new FacebookConnector().schedule({ text: "x" }, new Date()), /Facebook connector is not implemented yet/);
  });
});

describe("dry run", () => {
  it("records instead of posting", async () => {
    const c = new DryRunConnector();
    const r = await c.publish({ text: "x" }, { profileIds: ["p"] });
    assert.equal(r.status, "dry-run");
    assert.equal(c.records.length, 1);
  });
  it("is the default connector unless PORCHPOST_LIVE=1", () => {
    assert.equal(isLive({}), false);
    assert.equal(isLive({ PORCHPOST_LIVE: "1" }), true);
    assert.ok(createConnector({ live: false }) instanceof DryRunConnector);
    assert.ok(createConnector({ live: true, buffer: { accessToken: "t", fetch: mockFetch({}) } }) instanceof BufferConnector);
  });
});
