// Run: node --test lib/email/token.test.mts
import { test } from "node:test";
import assert from "node:assert/strict";
import { unsubscribeToken, verifyUnsubscribe } from "./token.ts";

process.env.CRON_SECRET = "test-secret";

test("same inputs give the same 32-hex token", () => {
  const t = unsubscribeToken("biz1", "sam@x.co");
  assert.match(t, /^[0-9a-f]{32}$/);
  assert.equal(unsubscribeToken("biz1", "sam@x.co"), t);
});

test("only the matching business and email verify", () => {
  const t = unsubscribeToken("biz1", "sam@x.co");
  assert.equal(verifyUnsubscribe("biz1", "sam@x.co", t), true);
  assert.equal(verifyUnsubscribe("biz1", "other@x.co", t), false);
  assert.equal(verifyUnsubscribe("biz2", "sam@x.co", t), false);
  assert.equal(verifyUnsubscribe("biz1", "sam@x.co", "nope"), false);
});

test("no secret configured: nothing verifies", () => {
  delete process.env.CRON_SECRET;
  assert.equal(verifyUnsubscribe("biz1", "sam@x.co", "0".repeat(32)), false);
});
