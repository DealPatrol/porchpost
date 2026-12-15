import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { SMS_CONSENT_TEXT } from "../consent.ts";
import {
  consentRecord,
  saveOnboarding,
  toE164,
  tradeCode,
  type Query,
} from "./onboarding.ts";
import type { Submission } from "../schema.ts";

const base: Submission = {
  businessName: "Green Acres",
  ownerName: "Pat",
  mobile: "(512) 555-0100",
  trade: "Lawn care",
  town: "Cullman",
  state: "AL",
  services: "Mowing, edging, ",
  tone: "Friendly",
  plan: "platforms",
  platforms: ["facebook", "instagram"],
  platformsSetup: ["instagram"],
  smsConsent: false,
};

function recorder(fail?: RegExp) {
  const calls: { text: string; params: unknown[] }[] = [];
  const query: Query = async (text, params = []) => {
    calls.push({ text, params });
    if (fail?.test(text)) throw new Error("boom");
    return /INTO businesses/.test(text) ? [{ id: "biz_1" }] : [];
  };
  return { calls, query };
}

describe("toE164", () => {
  it("assumes US +1 for 10-digit numbers", () => {
    assert.equal(toE164("(512) 555-0100"), "+15125550100");
    assert.equal(toE164("512.555.0100"), "+15125550100");
  });
  it("accepts 11 digits starting with 1 and E.164 input", () => {
    assert.equal(toE164("1 512 555 0100"), "+15125550100");
    assert.equal(toE164("+1 (512) 555-0100"), "+15125550100");
    assert.equal(toE164("+44 20 7946 0958"), "+442079460958");
  });
  it("rejects numbers it cannot place", () => {
    assert.equal(toE164("555-0100"), undefined);
    assert.equal(toE164("44 20 7946 0958"), undefined);
  });
});

describe("tradeCode", () => {
  it("maps form labels to engine trades", () => {
    assert.equal(tradeCode("Lawn care"), "lawn");
    assert.equal(tradeCode("HVAC"), "hvac");
    assert.equal(tradeCode("Roofing"), "roofing");
    assert.equal(tradeCode("Cleaning"), "cleaning");
    assert.equal(tradeCode("Plumbing"), undefined);
  });
});

describe("consent recording", () => {
  const now = new Date("2026-12-15T12:00:00Z");
  it("stores server timestamp and wording only when consented", () => {
    assert.deepEqual(consentRecord(true, now), {
      smsConsent: true,
      smsConsentAt: now,
      smsConsentText: SMS_CONSENT_TEXT,
    });
    assert.deepEqual(consentRecord(false, now), {
      smsConsent: false,
      smsConsentAt: null,
      smsConsentText: null,
    });
  });

  it("inserts the submission and upserts the business with consent", async () => {
    const { calls, query } = recorder();
    const res = await saveOnboarding(
      query,
      { ...base, smsConsent: true },
      { paid: true, now },
    );
    assert.equal(res.businessId, "biz_1");
    assert.equal(calls.length, 2);
    const [sub, biz] = calls;
    assert.match(sub.text, /INSERT INTO onboarding_submissions/);
    assert.deepEqual(sub.params.slice(15), [
      true,
      now,
      SMS_CONSENT_TEXT,
      ["facebook", "instagram"],
      ["instagram"],
    ]);
    assert.match(biz.text, /ON CONFLICT \(owner_phone\) DO UPDATE/);
    assert.doesNotMatch(biz.text, /buffer_profile_ids|facebook_page_id|google_location_id/);
    assert.deepEqual(biz.params.slice(1), [
      "Green Acres",
      "lawn",
      "Cullman",
      "AL",
      ["Mowing", "edging"],
      "Friendly",
      "+15125550100",
      "Pat",
      null,
      "platforms",
      true,
      now,
      ["facebook", "instagram"],
      ["instagram"],
    ]);
  });

  it("accepts a submission without consent", async () => {
    const { calls, query } = recorder();
    await saveOnboarding(query, base, { paid: false, now });
    assert.deepEqual(calls[0].params.slice(15, 18), [false, null, null]);
    assert.deepEqual(calls[1].params.slice(11, 13), [false, null]);
  });

  it("keeps the submission when the business upsert fails", async () => {
    const { calls, query } = recorder(/INTO businesses/);
    const errors: unknown[] = [];
    const original = console.error;
    console.error = (...args: unknown[]) => errors.push(args);
    try {
      const res = await saveOnboarding(query, base, { paid: false, now });
      assert.ok(res.submissionId.startsWith("sub_"));
      assert.equal(res.businessId, undefined);
    } finally {
      console.error = original;
    }
    assert.equal(calls.length, 2);
    assert.doesNotMatch(JSON.stringify(errors), /555|Pat|Green Acres/);
  });

  it("propagates a failed submission insert", async () => {
    const { query } = recorder(/onboarding_submissions/);
    await assert.rejects(saveOnboarding(query, base, { paid: false, now }));
  });
});
