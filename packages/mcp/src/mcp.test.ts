import assert from "node:assert/strict";
import { describe, it, mock } from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { DryRunConnector } from "@porchpost/connectors";
import { createPorchPostServer, type PorchPostServerOptions } from "./index.js";

const business = { name: "Cool Breeze HVAC", trade: "hvac", town: "Plano", state: "TX", services: ["AC repair", "furnace tune-up"] };

async function connect(opts: PorchPostServerOptions) {
  const server = createPorchPostServer(opts);
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: "test", version: "0.0.0" });
  await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);
  return client;
}

function parse(result: Awaited<ReturnType<Client["callTool"]>>) {
  const content = result.content as Array<{ type: string; text: string }>;
  return JSON.parse(content[0]!.text);
}

const grokReply = {
  headline: "Plano AC back to ice-cold",
  body: "Before: warm air and a failing capacitor. After: cold air in 40 minutes.",
  hashtags: ["#ACRepair"],
  cta: "Call us today.",
};
const xaiFetch = () =>
  mock.fn(async (_url: string, _init?: RequestInit) =>
    new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(grokReply) } }] }), { status: 200 }),
  );

describe("porchpost MCP server", () => {
  it("lists the three tools", async () => {
    const client = await connect({ live: false });
    const { tools } = await client.listTools();
    assert.deepEqual(tools.map((t) => t.name).sort(), ["draft_post", "review_to_post", "schedule_week"]);
  });

  it("draft_post calls Grok and dry-runs the publish", async () => {
    const connector = new DryRunConnector();
    const fetch = xaiFetch();
    const client = await connect({ live: false, connector, xai: { apiKey: "k", fetch } });
    const res = await client.callTool({
      name: "draft_post",
      arguments: { business, photoUrl: "https://example.com/unit.jpg", notes: "replaced capacitor", publish: true },
    });
    assert.ok(!res.isError);
    const data = parse(res);
    assert.equal(data.mode, "dry-run");
    assert.equal(data.generator, "grok");
    assert.equal(data.post.headline, grokReply.headline);
    assert.ok(data.post.hashtags.includes("#Plano"));
    assert.equal(data.published.status, "dry-run");
    assert.equal(connector.records[0]!.post.photoUrl, "https://example.com/unit.jpg");
    assert.equal(fetch.mock.callCount(), 1);
  });

  it("schedule_week schedules 7 posts", async () => {
    const connector = new DryRunConnector();
    const client = await connect({ live: false, connector });
    const data = parse(await client.callTool({ name: "schedule_week", arguments: { business, startDate: "2026-01-05", hourUtc: 14 } }));
    assert.equal(data.scheduled.length, 7);
    assert.equal(data.scheduled[0].when, "2026-01-05T14:00:00.000Z");
    assert.equal(connector.records.length, 7);
    assert.ok(connector.records.every((r) => r.action === "schedule"));
  });

  it("review_to_post rejects < 5 stars and converts 5 stars", async () => {
    const client = await connect({ live: false, connector: new DryRunConnector() });
    const bad = await client.callTool({ name: "review_to_post", arguments: { business, review: { author: "Al", rating: 3, text: "meh" } } });
    assert.equal(bad.isError, true);
    const good = parse(
      await client.callTool({ name: "review_to_post", arguments: { business, review: { author: "Jen K", rating: 5, text: "Fixed our AC same day!" } } }),
    );
    assert.match(good.text, /Fixed our AC same day!/);
    assert.equal(good.published, null);
  });

  it("reports a clear error in live mode without a Buffer token", async () => {
    const prev = process.env.BUFFER_ACCESS_TOKEN;
    delete process.env.BUFFER_ACCESS_TOKEN;
    try {
      const client = await connect({ live: true, xai: { apiKey: "k", fetch: xaiFetch() } });
      const res = await client.callTool({ name: "draft_post", arguments: { business, notes: "x", publish: true } });
      assert.equal(res.isError, true);
      assert.match((res.content as Array<{ text: string }>)[0]!.text, /BUFFER_ACCESS_TOKEN/);
    } finally {
      if (prev !== undefined) process.env.BUFFER_ACCESS_TOKEN = prev;
    }
  });
});
