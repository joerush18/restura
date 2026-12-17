import test from "node:test";
import assert from "node:assert/strict";
import { eventAction, sweepAction } from "./events.ts";

const session = (o: object) => ({ id: "cs_1", payment_status: "paid", payment_intent: "pi_1", metadata: { orderId: "o1" }, ...o });
const ev = (type: string, object: object, account: string | null = "acct_1") => ({ type, account, data: { object } });

test("a paid checkout releases the order", () => {
  assert.deepEqual(eventAction(ev("checkout.session.completed", session({}))), { kind: "paid", orderId: "o1", sessionId: "cs_1", intentId: "pi_1", account: "acct_1" });
  assert.deepEqual(eventAction(ev("checkout.session.async_payment_succeeded", session({}))).kind, "paid");
});
test("completed but not paid yet (delayed methods) waits", () => {
  assert.equal(eventAction(ev("checkout.session.completed", session({ payment_status: "unpaid" }))).kind, "ignore");
});
test("expired or failed checkouts drop the order", () => {
  assert.deepEqual(eventAction(ev("checkout.session.expired", session({ payment_status: "unpaid" }))), { kind: "dropped", orderId: "o1", sessionId: "cs_1", account: "acct_1" });
  assert.equal(eventAction(ev("checkout.session.async_payment_failed", session({}))).kind, "dropped");
});
test("events without an account or an order id are ignored", () => {
  assert.equal(eventAction(ev("checkout.session.completed", session({}), null)).kind, "ignore");
  assert.equal(eventAction(ev("checkout.session.completed", session({ metadata: {} }))).kind, "ignore");
});
test("full refunds made in Stripe are recorded; partial ones are not", () => {
  assert.deepEqual(eventAction(ev("charge.refunded", { amount: 2450, amount_refunded: 2450, payment_intent: "pi_1" })), { kind: "refunded", intentId: "pi_1", account: "acct_1" });
  assert.equal(eventAction(ev("charge.refunded", { amount: 2450, amount_refunded: 1000, payment_intent: "pi_1" })).kind, "ignore");
});
test("account updates refresh the restaurant", () => {
  assert.deepEqual(eventAction(ev("account.updated", { id: "acct_1" })), { kind: "account", accountId: "acct_1" });
});
test("anything else is ignored", () => assert.equal(eventAction(ev("payment_intent.created", {})).kind, "ignore"));

test("sweep: what to do with a checkout nobody heard back about", () => {
  assert.equal(sweepAction({ status: "complete", payment_status: "paid" }), "paid");
  assert.equal(sweepAction({ status: "complete", payment_status: "no_payment_required" }), "paid");
  assert.equal(sweepAction({ status: "complete", payment_status: "unpaid" }), "wait");
  assert.equal(sweepAction({ status: "expired", payment_status: "unpaid" }), "drop");
  assert.equal(sweepAction(null), "drop");
  assert.equal(sweepAction({ status: "open", payment_status: "unpaid" }), "wait");
});

test("a card-payments capability change refreshes the restaurant", () => {
  assert.deepEqual(eventAction(ev("capability.updated", { id: "card_payments", account: "acct_1", status: "active" })), { kind: "account", accountId: "acct_1" });
  assert.deepEqual(eventAction(ev("capability.updated", { id: "transfers", account: "acct_1", status: "active" })), { kind: "ignore" });
});
