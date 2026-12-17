// Run: node --test lib/deals/codes.test.mts
import { test } from "node:test";
import assert from "node:assert/strict";
import { makeCode, codePrefix } from "./codes.ts";

test("personal codes are readable and prefixed", () => {
  const c = makeCode("JOEY", new Uint8Array([0, 1, 2, 3, 250, 255]));
  assert.match(c, /^JOEY-[A-HJ-NP-Z2-9]{6}$/);
  assert.notEqual(makeCode("JOEY", new Uint8Array([9, 9, 9, 9, 9, 9])), makeCode("JOEY", new Uint8Array([8, 9, 9, 9, 9, 9])));
  assert.equal(codePrefix("Joey's Kitchen"), "JOEY");
  assert.equal(codePrefix("12 Café"), "12CA");
  assert.equal(codePrefix("!!"), "CODE");
});
