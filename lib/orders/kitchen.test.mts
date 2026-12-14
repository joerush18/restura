// Run: node --test lib/orders/kitchen.test.mts
import { test } from "node:test";
import assert from "node:assert/strict";
import { urgency, nextStatus, autoCutoffs, orderCode, trackStep } from "./kitchen.ts";

const NOW = new Date("2026-12-15T12:00:00Z");
const ago = (min: number) => new Date(NOW.getTime() - min * 60_000);

test("on time while within the longest prep time", () => {
  assert.equal(urgency(ago(14), [10, 15], NOW), "on-time");
});
test("late once past the longest prep time", () => {
  assert.equal(urgency(ago(16), [10, 15], NOW), "late");
});
test("very late at 10+ minutes over", () => {
  assert.equal(urgency(ago(25), [15], NOW), "very-late");
});
test("no prep times → 15 minute default", () => {
  assert.equal(urgency(ago(14), [], NOW), "on-time");
  assert.equal(urgency(ago(16), [], NOW), "late");
});
test("next status follows the kitchen flow", () => {
  assert.equal(nextStatus("PENDING"), "CONFIRMED");
  assert.equal(nextStatus("CONFIRMED"), "PREPARING");
  assert.equal(nextStatus("PREPARING"), "READY");
  assert.equal(nextStatus("READY"), "DELIVERED");
  assert.equal(nextStatus("DELIVERED"), null);
});

test("auto rules: unaccepted after 10 min, ready for 15 min", () => {
  const c = autoCutoffs(NOW);
  assert.equal(c.cancelPendingBefore.getTime(), ago(10).getTime());
  assert.equal(c.finishReadyBefore.getTime(), ago(15).getTime());
});
test("order code: the short code a customer copies or types", () => {
  assert.equal(orderCode("ORD-1797262312798-TXLPIJVU8"), "TXLPIJVU8");
  assert.equal(orderCode(" #txlpijvu8 "), "TXLPIJVU8");
  assert.equal(orderCode("https://x.com/restaurant/a/track?code=TXLPIJVU8"), "TXLPIJVU8");
  assert.equal(orderCode("abc"), null); // too short to be a code
  assert.equal(orderCode(""), null);
});
test("tracking steps", () => {
  assert.equal(trackStep("PENDING"), 0);
  assert.equal(trackStep("CONFIRMED"), 1);
  assert.equal(trackStep("PREPARING"), 2);
  assert.equal(trackStep("READY"), 3);
  assert.equal(trackStep("DELIVERED"), 4);
  assert.equal(trackStep("CANCELLED"), -1);
});
