import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, beforeEach, describe, it, mock } from "node:test";
import { DryRunConnector } from "@porchpost/connectors";
import { MemoryDraftStore, type Business } from "@porchpost/engine";
import {
  chainResolvers,
  computeTwilioSignature,
  createSmsHandler,
  createSmsWebHandler,
  handleInboundSms,
  loadAccounts,
  normalizePhone,
  resolverFromAccounts,
  resolverFromDatabase,
  rowToAccount,
  twiml,
  type SmsAppDeps,
} from "./index.js";

const OWNER = "+15125550100";
const business: Business = { id: "b1", name: "Peak Roofing", trade: "roofing", town: "Cedar Park", state: "TX", services: ["roof repair", "roof replacement"] };

function grokFetch(post: Record<string, unknown>) {
  return mock.fn(async (_u: string, _i?: RequestInit) =>
    new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(post) } }] })),
  );
}

const firstPost = { headline: "Cedar Park roof repair, before & after", body: "Hail-torn shingles replaced.", hashtags: ["#RoofRepair"], cta: "Call for a free inspection." };

let clock = new Date("2026-05-01T12:00:00Z");

function makeDeps(over: Partial<SmsAppDeps> = {}): SmsAppDeps & { connector: DryRunConnector } {
  return {
    store: new MemoryDraftStore(),
    connector: new DryRunConnector(),
    resolveBusiness: resolverFromAccounts([{ business, ownerPhones: [OWNER], profileIds: ["buf_profile"] }]),
    xai: { apiKey: "test", fetch: grokFetch(firstPost) },
    twilioAuthToken: "twilio_test_token",
    cronSecret: "cron_test_secret",
    now: () => clock,
    ...over,
  } as SmsAppDeps & { connector: DryRunConnector };
}

describe("twilio helpers", () => {
  it("matches twilio-node signatures", () => {
    // Expected value cross-checked against twilio-node getExpectedTwilioSignature().
    const sig = computeTwilioSignature("12345", "https://mycompany.com/myapp.php?foo=1&bar=2", {
      CallSid: "CA1234567890ABCDE",
      Caller: "+12349013030",
      Digits: "1234",
      From: "+12349013030",
      To: "+18005551212",
    });
    assert.equal(sig, "0/KCTR6DLpKmkAf8muzZqo1nDgQ=");
  });
  it("escapes TwiML", () => {
    assert.equal(twiml("a < b & c"), '<?xml version="1.0" encoding="UTF-8"?><Response><Message>a &lt; b &amp; c</Message></Response>');
  });
  it("normalizes phones", () => {
    assert.equal(normalizePhone("+1 (512) 555-0100"), OWNER);
  });
});

describe("handleInboundSms", () => {
  beforeEach(() => {
    clock = new Date("2026-05-01T12:00:00Z");
  });

  it("photo -> draft -> edit -> Y posts via the connector", async () => {
    const deps = makeDeps();
    const reply1 = await handleInboundSms({ From: OWNER, Body: "hail repair", NumMedia: "1", MediaUrl0: "https://api.twilio.com/m/1.jpg", MediaContentType0: "image/jpeg" }, deps);
    assert.match(reply1, /Cedar Park roof repair/);
    assert.match(reply1, /Reply Y to post or send edits/);

    deps.xai = { apiKey: "test", fetch: grokFetch({ ...firstPost, body: "Hail-torn shingles replaced in one afternoon." }) };
    const reply2 = await handleInboundSms({ From: OWNER, Body: "say it took one afternoon", NumMedia: "0" }, deps);
    assert.match(reply2, /^Updated draft:/);
    assert.match(reply2, /one afternoon/);

    const reply3 = await handleInboundSms({ From: OWNER, Body: "Y", NumMedia: "0" }, deps);
    assert.match(reply3, /^Posted!/);
    assert.equal(deps.connector.records.length, 1);
    assert.match(deps.connector.records[0]!.post.text, /one afternoon/);
    assert.equal(deps.connector.records[0]!.post.photoUrl, "https://api.twilio.com/m/1.jpg");
    assert.deepEqual(deps.connector.records[0]!.profileIds, ["buf_profile"]);
    const [draft] = await deps.store.list();
    assert.equal(draft!.status, "posted");
    assert.equal(draft!.revisions, 1);
  });

  it("rejects unknown phones and handles no pending draft", async () => {
    const deps = makeDeps();
    assert.match(await handleInboundSms({ From: "+19998887777", Body: "Y" }, deps), /isn't set up/);
    assert.match(await handleInboundSms({ From: OWNER, Body: "yes" }, deps), /No draft waiting/);
  });

  it("N discards the draft", async () => {
    const deps = makeDeps();
    await handleInboundSms({ From: OWNER, NumMedia: "1", MediaUrl0: "https://x/1.jpg" }, deps);
    assert.match(await handleInboundSms({ From: OWNER, Body: "no" }, deps), /discarded/);
    assert.equal((await deps.store.list({ status: "expired" })).length, 1);
  });

  it("keeps the draft pending if publishing fails", async () => {
    const deps = makeDeps();
    deps.connector.publish = async () => { throw new Error("buffer down"); };
    await handleInboundSms({ From: OWNER, NumMedia: "1", MediaUrl0: "https://x/1.jpg" }, deps);
    assert.match(await handleInboundSms({ From: OWNER, Body: "Y" }, deps), /Couldn't post/);
    const [d] = await deps.store.list();
    assert.equal(d!.status, "pending");
    assert.equal(d!.error, "buffer down");
  });
});

describe("HTTP handler", () => {
  let server: Server;
  let base: string;
  let deps: ReturnType<typeof makeDeps>;

  before(async () => {
    deps = makeDeps({ publicBaseUrl: "https://sms.example.com" });
    const handler = createSmsHandler(deps);
    server = createServer((req, res) => void handler(req, res));
    await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  after(() => new Promise<void>((r) => server.close(() => r())));

  async function inbound(params: Record<string, string>, signature?: string) {
    const sig = signature ?? computeTwilioSignature("twilio_test_token", "https://sms.example.com/twilio/inbound", params);
    return fetch(`${base}/twilio/inbound`, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded", "x-twilio-signature": sig },
      body: new URLSearchParams(params).toString(),
    });
  }

  it("rejects a bad Twilio signature", async () => {
    const res = await inbound({ From: OWNER, Body: "Y" }, "bogus");
    assert.equal(res.status, 403);
  });

  it("replies with TwiML for a signed MMS", async () => {
    clock = new Date("2026-05-01T12:00:00Z");
    const res = await inbound({ From: OWNER, Body: "", NumMedia: "1", MediaUrl0: "https://api.twilio.com/m/2.jpg", MediaContentType0: "image/png" });
    assert.equal(res.status, 200);
    assert.match(res.headers.get("content-type")!, /text\/xml/);
    const xml = await res.text();
    assert.match(xml, /<Response><Message>Here&apos;s your draft post:/);
    assert.match(xml, /Reply Y to post or send edits\./);
  });

  it("protects /cron/auto-post and posts drafts older than 24h", async () => {
    assert.equal((await fetch(`${base}/cron/auto-post`, { method: "POST" })).status, 401);
    assert.equal((await fetch(`${base}/cron/auto-post`, { method: "POST", headers: { authorization: "Bearer nope" } })).status, 401);

    clock = new Date("2026-05-01T20:00:00Z"); // only 8h later
    let res = await fetch(`${base}/cron/auto-post`, { method: "POST", headers: { authorization: "Bearer cron_test_secret" } });
    assert.equal(((await res.json()) as { posted: number }).posted, 0);

    clock = new Date("2026-05-02T12:00:01Z"); // 24h later
    const before = deps.connector.records.length;
    res = await fetch(`${base}/cron/auto-post`, { method: "GET", headers: { authorization: "Bearer cron_test_secret" } });
    const body = (await res.json()) as { posted: number };
    assert.equal(body.posted, 1);
    assert.equal(deps.connector.records.length, before + 1);
    assert.deepEqual(deps.connector.records.at(-1)!.profileIds, ["buf_profile"]);
  });

  it("serves health and 404s", async () => {
    assert.equal((await fetch(`${base}/api/health`)).status, 200);
    assert.equal((await fetch(`${base}/nope`)).status, 404);
  });
});

describe("config", () => {
  it("loads a single business from env", async () => {
    const [a] = await loadAccounts({
      BUSINESS_NAME: "Peak Roofing",
      BUSINESS_TRADE: "Roofing",
      BUSINESS_TOWN: "Cedar Park",
      BUSINESS_STATE: "TX",
      BUSINESS_SERVICES: "roof repair, gutters",
      OWNER_PHONES: OWNER,
      BUFFER_PROFILE_IDS: "p1,p2",
    });
    assert.equal(a!.business.trade, "roofing");
    assert.deepEqual(a!.business.services, ["roof repair", "gutters"]);
    assert.deepEqual(a!.profileIds, ["p1", "p2"]);
  });
  it("rejects bad trades", async () => {
    await assert.rejects(loadAccounts({ BUSINESS_NAME: "X", BUSINESS_TRADE: "plumbing" }), /BUSINESS_TRADE/);
  });
});

describe("web (fetch) handler, as used by Next.js on Vercel", () => {
  it("validates the signature against PUBLIC_BASE_URL and reads the raw form body", async () => {
    clock = new Date("2026-05-01T12:00:00Z");
    const deps = makeDeps({ publicBaseUrl: "https://porchpost-beta.vercel.app" });
    const handler = createSmsWebHandler(deps);
    const params = { From: OWNER, Body: "", NumMedia: "1", MediaUrl0: "https://api.twilio.com/m/3.jpg", MediaContentType0: "image/jpeg" };
    const signature = computeTwilioSignature("twilio_test_token", "https://porchpost-beta.vercel.app/api/twilio/inbound", params);
    // Internally the function may see a different host; the public URL is what Twilio signed.
    const res = await handler(
      new Request("http://internal-host/api/twilio/inbound", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded", "x-twilio-signature": signature },
        body: new URLSearchParams(params).toString(),
      }),
    );
    assert.equal(res.status, 200);
    assert.match(await res.text(), /Reply Y to post or send edits/);
  });

  it("also accepts the URL rebuilt from x-forwarded-proto/host (custom domain)", async () => {
    const deps = makeDeps({ publicBaseUrl: "https://porchpost-beta.vercel.app" });
    const handler = createSmsWebHandler(deps);
    const params = { From: OWNER, Body: "hello" };
    const signature = computeTwilioSignature("twilio_test_token", "https://porchpost.example.com/api/twilio/inbound", params);
    const res = await handler(
      new Request("http://internal-host/api/twilio/inbound", {
        method: "POST",
        headers: { "x-twilio-signature": signature, "x-forwarded-proto": "https", "x-forwarded-host": "porchpost.example.com" },
        body: new URLSearchParams(params).toString(),
      }),
    );
    assert.equal(res.status, 200);
    const bad = await handler(
      new Request("http://internal-host/api/twilio/inbound", { method: "POST", headers: { "x-twilio-signature": signature }, body: new URLSearchParams(params).toString() }),
    );
    assert.equal(bad.status, 403);
  });

  it("runs the cron with Vercel's Authorization: Bearer CRON_SECRET (GET)", async () => {
    const handler = createSmsWebHandler(makeDeps());
    assert.equal((await handler(new Request("http://h/api/cron/auto-post"))).status, 401);
    const res = await handler(new Request("http://h/api/cron/auto-post", { headers: { authorization: "Bearer cron_test_secret" } }));
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { posted: 0, results: [] });
    assert.equal(await (await handler(new Request("http://h/api/health"))).text(), "ok");
  });
});

describe("database business lookup", () => {
  const row = {
    id: "biz_1", name: "Peak Roofing", trade: "Roofing", town: "Cedar Park", state: "TX", services: ["roof repair"],
    tone: null, contact_phone: null, website: null, owner_phone: "+1 (512) 555-0100", buffer_profile_ids: ["p1"], active: true,
  };

  it("maps rows and normalizes the phone parameter", async () => {
    const seen: unknown[][] = [];
    const resolve = resolverFromDatabase(async (_sql, params = []) => {
      seen.push(params);
      return params[0] === OWNER ? [row] : [];
    });
    const account = await resolve("+1 512-555-0100");
    assert.equal(account?.business.trade, "roofing");
    assert.deepEqual(account?.profileIds, ["p1"]);
    assert.deepEqual(seen[0], [OWNER]);
    assert.equal(rowToAccount({ ...row, trade: "Lawn care" })?.business.trade, "lawn");
  });

  it("falls back to env accounts", async () => {
    const resolve = chainResolvers(async () => undefined, resolverFromAccounts([{ business, ownerPhones: [OWNER] }]));
    assert.equal((await resolve(OWNER))?.business.name, "Peak Roofing");
  });
});
