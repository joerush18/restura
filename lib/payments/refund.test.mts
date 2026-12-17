import test from "node:test";
import assert from "node:assert/strict";
import { refundDecision } from "./refund.ts";

const o = (paymentStatus: string, paymentMethod: string | null, stripePaymentIntentId: string | null = "pi_1") => ({ paymentStatus, paymentMethod, stripePaymentIntentId });
test("a paid online order is refunded", () => assert.equal(refundDecision(o("PAID", "ONLINE")), "refund"));
test("counter payments are refunded by hand, not through Stripe", () => {
  assert.equal(refundDecision(o("PAID", "CASH")), "none");
  assert.equal(refundDecision(o("PAID", "CARD")), "none");
});
test("unpaid, already refunded or failed orders are left alone", () => {
  assert.equal(refundDecision(o("UNPAID", null, null)), "none");
  assert.equal(refundDecision(o("REFUNDED", "ONLINE")), "none");
  assert.equal(refundDecision(o("REFUND_FAILED", "ONLINE")), "none");
});
test("no Stripe payment to refund without its id", () => assert.equal(refundDecision(o("PAID", "ONLINE", null)), "none"));
