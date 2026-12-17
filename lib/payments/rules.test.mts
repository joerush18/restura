import test from "node:test";
import assert from "node:assert/strict";
import { paymentPlan, toCents, paymentLabel, takesOnlineOrders } from "./rules.ts";

const base = { payAtCounter: false, total: 24.5, stripeReady: true, paymentsOn: true, dineInAtEnd: false };
test("pickup and delivery always pay online", () => {
  assert.equal(paymentPlan({ ...base, orderType: "TAKEAWAY" }), "online");
  assert.equal(paymentPlan({ ...base, orderType: "DELIVERY", payAtCounter: true }), "online");
});
test("pickup without Stripe is refused", () => {
  assert.deepEqual(paymentPlan({ ...base, orderType: "TAKEAWAY", stripeReady: false }), { error: "We're not taking online orders right now." });
});
test("table orders choose", () => {
  assert.equal(paymentPlan({ ...base, orderType: "DINE_IN" }), "online");
  assert.equal(paymentPlan({ ...base, orderType: "DINE_IN", payAtCounter: true }), "counter");
  assert.equal(paymentPlan({ ...base, orderType: "DINE_IN", stripeReady: false }), "counter");
});
test("a fully discounted order skips payment", () => {
  assert.equal(paymentPlan({ ...base, orderType: "TAKEAWAY", total: 0, stripeReady: false }), "free");
});
test("totals Stripe can't charge are refused", () => {
  assert.deepEqual(paymentPlan({ ...base, orderType: "TAKEAWAY", total: 0.3 }), { error: "That total can't be paid online." });
});
test("cents are whole numbers", () => {
  assert.equal(toCents(24.5), 2450);
  assert.equal(toCents(19.99), 1999);
  assert.equal(toCents(0.1 + 0.2), 30);
});
test("labels", () => {
  assert.equal(paymentLabel({ paymentStatus: "PAID", paymentMethod: "ONLINE" }), "Paid online");
  assert.equal(paymentLabel({ paymentStatus: "PAID", paymentMethod: "CASH" }), "Paid · cash");
  assert.equal(paymentLabel({ paymentStatus: "PAID", paymentMethod: "CARD" }), "Paid · card");
  assert.equal(paymentLabel({ paymentStatus: "PAID", paymentMethod: null }), "Nothing to pay");
  assert.equal(paymentLabel({ paymentStatus: "UNPAID", paymentMethod: null }), "Unpaid");
  assert.equal(paymentLabel({ paymentStatus: "REFUNDED", paymentMethod: "ONLINE" }), "Refunded");
  assert.equal(paymentLabel({ paymentStatus: "REFUND_FAILED", paymentMethod: "ONLINE" }), "Refund failed: refund it in Stripe");
});
test("online ordering needs Stripe and ordering switched on", () => {
  assert.equal(takesOnlineOrders({ stripeReady: true, acceptingOrders: true, paymentsOn: true }), true);
  assert.equal(takesOnlineOrders({ stripeReady: true, acceptingOrders: null, paymentsOn: true }), true);
  assert.equal(takesOnlineOrders({ stripeReady: false, acceptingOrders: true, paymentsOn: true }), false);
  assert.equal(takesOnlineOrders({ stripeReady: true, acceptingOrders: false, paymentsOn: true }), false);
});

test("with payments switched off, every order is paid at the counter or on pickup", () => {
  const off = { ...base, paymentsOn: false, stripeReady: false };
  assert.equal(paymentPlan({ ...off, orderType: "TAKEAWAY" }), "counter");
  assert.equal(paymentPlan({ ...off, orderType: "DELIVERY" }), "counter");
  assert.equal(paymentPlan({ ...off, orderType: "DINE_IN" }), "counter");
  assert.equal(paymentPlan({ ...base, paymentsOn: false, orderType: "TAKEAWAY" }), "counter"); // even with Stripe connected
  assert.equal(paymentPlan({ ...off, orderType: "TAKEAWAY", total: 0 }), "free");
});
test("with payments switched off, ordering only needs ordering switched on", () => {
  assert.equal(takesOnlineOrders({ stripeReady: false, acceptingOrders: true, paymentsOn: false }), true);
  assert.equal(takesOnlineOrders({ stripeReady: false, acceptingOrders: null, paymentsOn: false }), true);
  assert.equal(takesOnlineOrders({ stripeReady: true, acceptingOrders: false, paymentsOn: false }), false);
});

test("pay-at-the-end tables never pay when ordering", () => {
  assert.equal(paymentPlan({ ...base, orderType: "DINE_IN", dineInAtEnd: true }), "counter");
  assert.equal(paymentPlan({ ...base, orderType: "TAKEAWAY", dineInAtEnd: true }), "online");
});
