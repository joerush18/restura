import { test } from "node:test";
import assert from "node:assert/strict";
import { dealsForBill } from "./rules.ts";

type DealRule = Parameters<typeof dealsForBill>[0][number];

const deal = (over: Partial<DealRule> = {}): DealRule => ({
  id: "d1", name: "Deal", kind: "PERCENT", value: 10, scope: "ORDER", menuIds: [], categoryIds: [], buyQty: null, getQty: null,
  getPercent: null, getMenuIds: [], getCategoryIds: [], maxPerOrder: null, code: null, membersOnly: false, minSubtotal: null,
  orderTypes: [], startsAt: null, endsAt: null, days: [], startMinute: null, endMinute: null, maxUses: null, perGuest: null,
  uses: 0, isActive: true, ...over,
});
const lines = [{ menuId: "curry", categoryIds: ["mains"], unitPrice: 20, quantity: 2 }];
const at = { subtotal: 40, now: new Date("2026-12-17T12:00:00Z"), timeZone: null };

test("a bill lists every automatic deal that applies, best first", () => {
  const r = dealsForBill([deal({ id: "a", name: "10% off" }), deal({ id: "b", name: "$5 off", kind: "AMOUNT", value: 5 }), deal({ id: "c", name: "Pickup only", orderTypes: ["PICKUP"] })], lines, at, null);
  assert.deepEqual(r.options.map((o) => [o.dealId, o.amount]), [["b", 5], ["a", 4]]);
  assert.equal(r.codeMessage, null);
});

test("a code deal is offered only once its code is typed", () => {
  const coded = deal({ id: "k", name: "Staff", code: "STAFF20", value: 20 });
  assert.deepEqual(dealsForBill([coded], lines, at, null).options, []);
  const r = dealsForBill([coded], lines, at, "staff20");
  assert.deepEqual(r.options.map((o) => [o.dealId, o.label, o.amount, o.isCode]), [["k", "STAFF20", 8, true]]);
});

test("a code that doesn't work says why", () => {
  assert.equal(dealsForBill([], lines, at, "NOPE1").codeMessage, "This code isn't valid");
  assert.equal(dealsForBill([deal({ code: "BIG", minSubtotal: 100 })], lines, at, "BIG").options.length, 0);
  assert.match(dealsForBill([deal({ code: "BIG1", minSubtotal: 100 })], lines, at, "BIG1").codeMessage ?? "", /\$60\.00/);
});
