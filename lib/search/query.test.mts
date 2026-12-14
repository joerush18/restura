// Run: node --test lib/search/query.test.mts
import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeQuery } from "./query.ts";

test("trims and collapses spaces", () => {
  assert.deepEqual(normalizeQuery("  Mo  mo "), { text: "Mo mo", digits: null });
});
test("too short or only symbols → null", () => {
  assert.equal(normalizeQuery("a"), null);
  assert.equal(normalizeQuery(" -- "), null);
  assert.equal(normalizeQuery("()"), null);
});
test("phone digits kept when ≥ 3 digits", () => {
  assert.equal(normalizeQuery("0412 345")?.digits, "0412345");
  assert.equal(normalizeQuery("+61 (412) 345-678")?.digits, "61412345678");
});
test("fewer than 3 digits → no phone match", () => {
  assert.equal(normalizeQuery("12")?.digits, null);
  assert.equal(normalizeQuery("table 4")?.digits, null);
});
