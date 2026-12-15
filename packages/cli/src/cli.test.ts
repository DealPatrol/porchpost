import assert from "node:assert/strict";
import { describe, it, mock } from "node:test";
import { DryRunConnector } from "@porchpost/connectors";
import { main, type CliIO } from "./index.js";

const bizFlags = ["--name", "Sparkle Maids", "--trade", "cleaning", "--town", "Frisco", "--state", "TX", "--services", "deep cleaning,move-out cleaning"];

function io(extra: Partial<CliIO> = {}) {
  let out = "";
  let err = "";
  const value: CliIO = {
    stdout: (t) => (out += t),
    stderr: (t) => (err += t),
    env: {},
    connector: new DryRunConnector(),
    ...extra,
  };
  return { io: value, out: () => out, err: () => err };
}

describe("porchpost CLI", () => {
  it("prints help", async () => {
    const t = io();
    assert.equal(await main(["--help"], t.io), 0);
    assert.match(t.out(), /porchpost draft/);
  });

  it("draft uses the offline template without a key (dry run)", async () => {
    // Must not pick up a real key from the shell, and must never reach the network.
    const saved = process.env.XAI_API_KEY;
    delete process.env.XAI_API_KEY;
    const fetch = mock.fn(async (_u: string, _i?: RequestInit) => new Response("unexpected", { status: 500 }));
    try {
      const t = io({ env: {}, fetch });
      assert.equal(await main(["draft", ...bizFlags, "--notes", "Move-out clean, 3 bed 2 bath"], t.io), 0);
      assert.match(t.out(), /Frisco/);
      assert.match(t.out(), /#Frisco/);
      assert.match(t.err(), /offline template/);
      assert.equal(fetch.mock.callCount(), 0);
    } finally {
      if (saved !== undefined) process.env.XAI_API_KEY = saved;
    }
  });

  it("draft calls Grok when XAI_API_KEY is set and publishes in dry run", async () => {
    const fetch = mock.fn(async (_u: string, _i?: RequestInit) =>
      new Response(
        JSON.stringify({ choices: [{ message: { content: JSON.stringify({ headline: "Frisco kitchen, sparkling", body: "Before/after.", hashtags: [], cta: "Book now." }) } }] }),
      ),
    );
    const connector = new DryRunConnector();
    const t = io({ env: { XAI_API_KEY: "k", XAI_MODEL: "grok-x" }, fetch, connector });
    assert.equal(await main(["draft", ...bizFlags, "--photo", "https://example.com/k.jpg", "--publish", "--json"], t.io), 0);
    const data = JSON.parse(t.out());
    assert.equal(data.post.headline, "Frisco kitchen, sparkling");
    assert.equal(data.published.status, "dry-run");
    assert.equal(connector.records[0]!.post.photoUrl, "https://example.com/k.jpg");
    assert.equal(JSON.parse(fetch.mock.calls[0]!.arguments[1]!.body as string).model, "grok-x");
  });

  it("week schedules 7 seasonal posts", async () => {
    const connector = new DryRunConnector();
    const t = io({ connector });
    assert.equal(await main(["week", ...bizFlags, "--start", "2026-12-01", "--json"], t.io), 0);
    const data = JSON.parse(t.out());
    assert.equal(data.scheduled.length, 7);
    assert.equal(connector.records.length, 7);
    assert.equal(data.scheduled[0].when, "2026-12-01T15:00:00.000Z");
  });

  it("review converts a 5-star review", async () => {
    const t = io();
    assert.equal(await main(["review", ...bizFlags, "--author", "Dana R", "--rating", "5", "--text", "Spotless!"], t.io), 0);
    assert.match(t.out(), /Spotless!/);
  });

  it("validates business flags", async () => {
    const t = io();
    assert.equal(await main(["draft", "--name", "X", "--trade", "plumbing", "--town", "A", "--state", "TX"], t.io), 2);
    assert.match(t.err(), /--trade must be one of/);
    const t2 = io();
    assert.equal(await main(["week", "--name", "X"], t2.io), 2);
    assert.match(t2.err(), /--trade, --town, --state/);
  });

  it("serve-mcp starts the MCP server", async () => {
    const serveMcp = mock.fn(async (_o: { live: boolean }) => undefined);
    const t = io({ serveMcp, env: { PORCHPOST_LIVE: "1" } });
    assert.equal(await main(["serve-mcp"], t.io), 0);
    assert.deepEqual(serveMcp.mock.calls[0]!.arguments[0], { live: true });
  });
});
