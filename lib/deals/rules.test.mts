// Run: node --test lib/deals/rules.test.mts
import { test } from "node:test";
import assert from "node:assert/strict";
import { badgeText, checkDeal, discountAmount, isLiveNow, localParts, normalizeCode, orderTotal, pickBest } from "./rules.ts";

type Deal = Parameters<typeof checkDeal>[0];
type Line = Parameters<typeof checkDeal>[1][number];
type Ctx = Parameters<typeof checkDeal>[2];

const deal = (over: Partial<Deal> = {}): Deal => ({
  id: "d1",
  name: "Deal",
  kind: "PERCENT",
  value: 10,
  scope: "ORDER",
  menuIds: [],
  categoryIds: [],
  buyQty: null,
  getQty: null,
  getPercent: null,
  getMenuIds: [],
  getCategoryIds: [],
  maxPerOrder: null,
  code: null,
  membersOnly: false,
  minSubtotal: null,
  orderTypes: [],
  startsAt: null,
  endsAt: null,
  days: [],
  startMinute: null,
  endMinute: null,
  maxUses: null,
  perGuest: null,
  uses: 0,
  isActive: true,
  ...over,
});
const line = (menuId: string, unitPrice: number, quantity = 1, categoryIds: string[] = []): Line => ({ menuId, unitPrice, quantity, categoryIds });
const sub = (lines: Line[]) => lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0);
const ctx = (lines: Line[], over: Partial<Ctx> = {}): Ctx => ({
  orderType: "TAKEAWAY",
  subtotal: sub(lines),
  deliveryFee: 0,
  isMember: false,
  guestUses: 0,
  now: new Date("2026-12-16T12:00:00Z"), // a Wednesday
  timeZone: "UTC",
  ...over,
});
const amount = (d: Deal, lines: Line[], over: Partial<Ctx> = {}) => discountAmount(d, lines, ctx(lines, over));

test("whole-order percent and amount", () => {
  const lines = [line("a", 20, 2)];
  assert.equal(amount(deal(), lines), 4);
  assert.equal(amount(deal({ kind: "AMOUNT", value: 50 }), lines), 40); // never more than the subtotal
  assert.equal(amount(deal({ value: 15 }), [line("a", 9.99)]), 1.5); // rounded to the cent
});

test("dish deals only touch matching dishes", () => {
  const lines = [line("momo", 3.5, 2), line("tea", 2, 1, ["drinks"])];
  assert.equal(amount(deal({ kind: "AMOUNT", value: 5, scope: "DISHES", menuIds: ["momo"] }), lines), 7); // capped per item
  assert.equal(amount(deal({ value: 50, scope: "DISHES", categoryIds: ["drinks"] }), lines), 1);
  assert.equal(amount(deal({ scope: "DISHES", menuIds: ["none"] }), lines), 0);
});

test("free delivery only on delivery", () => {
  const lines = [line("a", 30)];
  const d = deal({ kind: "FREE_DELIVERY", code: "FREEDEL" });
  const r = checkDeal(d, lines, ctx(lines));
  assert.deepEqual(r, { ok: false, reason: "This code is for delivery orders" });
  assert.deepEqual(checkDeal(d, lines, ctx(lines, { orderType: "DELIVERY", deliveryFee: 10 })), { ok: true, amount: 10 });
});

test("minimum spend gives a nudge", () => {
  const lines = [line("a", 24)];
  const r = checkDeal(deal({ minSubtotal: 30 }), lines, ctx(lines));
  assert.equal(r.ok, false);
  if (!r.ok) {
    assert.equal(r.reason, "Spend $6.00 more to use this code");
    assert.equal(r.nudge, "Spend $6.00 more to use this deal");
  }
});

const b2g1 = (over: Partial<Deal> = {}) =>
  deal({ kind: "BUY_X_GET_Y", value: 0, scope: "DISHES", menuIds: ["momo"], buyQty: 2, getQty: 1, getPercent: 100, ...over });

test("buy 2 get 1 free on the same dishes: cheapest in each group", () => {
  assert.equal(amount(b2g1(), [line("momo", 12), line("momo", 10), line("momo", 8)]), 8);
  assert.equal(amount(b2g1(), [line("momo", 12, 2), line("momo", 10, 2), line("momo", 8, 2)]), 18); // groups 12,12,10 | 10,8,8
  assert.equal(amount(b2g1({ maxPerOrder: 1 }), [line("momo", 12, 6)]), 12);
  assert.equal(amount(b2g1(), [line("momo", 12, 2)]), 0); // only X so far
});

test("buy X get Y on different dishes: cheapest get items, overlap counts as buy", () => {
  const d = deal({
    kind: "BUY_X_GET_Y", value: 0, scope: "DISHES", menuIds: ["main"], buyQty: 1, getQty: 1, getPercent: 50, getCategoryIds: ["drinks"],
  });
  const lines = [line("main", 15, 2), line("lassi", 4, 1, ["drinks"]), line("tea", 3, 1, ["drinks"]), line("water", 2, 1, ["drinks"])];
  assert.equal(amount(d, lines), 2.5); // 50% of 3 and 2
  // A main that is also in the drinks category is a buy item first
  const both = [line("main", 15, 1, ["drinks"]), line("tea", 3, 1, ["drinks"])];
  assert.equal(amount(d, both), 1.5);
});

test("a buy-X-get-Y one short nudges", () => {
  const lines = [line("momo", 10, 2)];
  const r = checkDeal(b2g1(), lines, ctx(lines), { momo: "Momo" });
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(r.nudge, "Add 1 more Momo to get 1 free");
});

test("time windows use the restaurant's time zone and can cross midnight", () => {
  const lunch = deal({ startMinute: 12 * 60, endMinute: 15 * 60 });
  const lines = [line("a", 20)];
  const at = (iso: string, timeZone = "Asia/Kathmandu") => checkDeal(lunch, lines, ctx(lines, { now: new Date(iso), timeZone })).ok;
  assert.equal(at("2026-12-16T06:00:00Z"), false); // 11:45 in Kathmandu
  assert.equal(at("2026-12-16T06:30:00Z"), true); // 12:15
  const late = deal({ startMinute: 22 * 60, endMinute: 2 * 60 });
  const lateAt = (iso: string) => checkDeal(late, lines, ctx(lines, { now: new Date(iso) })).ok;
  assert.equal(lateAt("2026-12-16T23:00:00Z"), true);
  assert.equal(lateAt("2026-12-17T01:00:00Z"), true);
  assert.equal(lateAt("2026-12-16T12:00:00Z"), false);
  assert.deepEqual(localParts(new Date("2026-12-16T12:00:00Z"), "Not/AZone"), { day: 3, minute: 720 });
});

test("days, dates, limits and members", () => {
  const lines = [line("a", 20)];
  const reason = (d: Deal, over: Partial<Ctx> = {}) => {
    const r = checkDeal(d, lines, ctx(lines, over));
    return r.ok ? "ok" : r.reason;
  };
  assert.equal(reason(deal({ days: [1, 2, 3, 4, 5] }), { now: new Date("2026-12-19T12:00:00Z") }), "This code isn't on right now"); // Saturday
  assert.equal(reason(deal({ endsAt: new Date("2026-12-01") })), "This code has ended");
  assert.equal(reason(deal({ startsAt: new Date("2027-01-01") })), "This code isn't valid");
  assert.equal(reason(deal({ maxUses: 5, uses: 5 })), "This code has ended");
  assert.equal(reason(deal({ perGuest: 1 }), { guestUses: 1 }), "You've already used this code");
  assert.equal(reason(deal({ membersOnly: true })), "Members only: join the club to use it");
  assert.equal(reason(deal({ membersOnly: true }), { isMember: true }), "ok");
  assert.equal(reason(deal({ isActive: false })), "This code isn't valid");
  assert.equal(reason(deal({ orderTypes: ["DELIVERY"] })), "This code is for delivery orders");
  assert.equal(reason(deal({ orderTypes: ["DINE_IN", "TAKEAWAY"] }), { orderType: "DELIVERY" }), "This code is for dine-in and pickup orders");
});

test("codes, best pick, totals and badges", () => {
  assert.equal(normalizeCode(" welcome10 "), "WELCOME10");
  assert.equal(normalizeCode("joey-7kq2"), "JOEY-7KQ2");
  assert.equal(normalizeCode("a"), null);
  assert.equal(normalizeCode("no spaces"), null);
  assert.deepEqual(pickBest([{ id: "a", label: "A", amount: 3 }, { id: "b", label: "B", amount: 3 }, { id: "c", label: "C", amount: 2 }])?.id, "a");
  assert.equal(pickBest([]), null);
  assert.equal(orderTotal(40, 50, 10), 0);
  assert.equal(orderTotal(40, 10, 10), 40); // free delivery: the discount is the fee
  assert.equal(orderTotal(40, 4, 0), 36);
  assert.equal(badgeText(deal({ value: 20 })), "20% off");
  assert.equal(badgeText(deal({ kind: "AMOUNT", value: 2 })), "$2 off");
  assert.equal(badgeText(deal({ kind: "AMOUNT", value: 2.5 })), "$2.50 off");
  assert.equal(badgeText(deal({ kind: "FREE_DELIVERY" })), "Free delivery");
  assert.equal(badgeText(b2g1()), "Buy 2 get 1 free");
  assert.equal(badgeText(b2g1({ getPercent: 50 })), "Buy 2 get 1 50% off");
});

test("live now: ignores basket rules, respects dates, limits and hours", () => {
  const now = new Date("2026-12-16T12:00:00Z");
  assert.equal(isLiveNow(deal({ minSubtotal: 100, orderTypes: ["DELIVERY"] }), now, "UTC"), true);
  assert.equal(isLiveNow(deal({ isActive: false }), now, "UTC"), false);
  assert.equal(isLiveNow(deal({ maxUses: 1, uses: 1 }), now, "UTC"), false);
  assert.equal(isLiveNow(deal({ startMinute: 13 * 60, endMinute: 15 * 60 }), now, "UTC"), false);
  assert.equal(isLiveNow(deal({ endsAt: new Date("2026-12-17") }), now, "UTC"), true);
});
