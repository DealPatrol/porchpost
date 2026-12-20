import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { tradeFromQuery, tradePage, tradePages } from "./trades.ts";

describe("tradeFromQuery", () => {
  it("accepts page slugs, engine codes and labels", () => {
    assert.equal(tradeFromQuery("lawn-care"), "Lawn care");
    assert.equal(tradeFromQuery("lawn"), "Lawn care");
    assert.equal(tradeFromQuery("Lawn care"), "Lawn care");
    assert.equal(tradeFromQuery(" HVAC "), "HVAC");
    assert.equal(tradeFromQuery("roofing"), "Roofing");
    assert.equal(tradeFromQuery("Cleaning"), "Cleaning");
  });
  it("ignores unknown or missing values", () => {
    assert.equal(tradeFromQuery(undefined), undefined);
    assert.equal(tradeFromQuery(""), undefined);
    assert.equal(tradeFromQuery("plumbing"), undefined);
  });
});

describe("tradePages", () => {
  it("covers the four onboarding trades once each", () => {
    assert.deepEqual(tradePages.map((t) => t.label).sort(), [
      "Cleaning",
      "HVAC",
      "Lawn care",
      "Roofing",
    ]);
  });
  it("gives every page four seasons and FAQs", () => {
    for (const t of tradePages) {
      assert.deepEqual(
        t.seasons.map((s) => s.season),
        ["Spring", "Summer", "Fall", "Winter"],
      );
      assert.ok(t.faq.length >= 3);
      assert.equal(tradePage(t.slug), t);
    }
  });
});
