// Run: node --test lib/deals/input.test.mts
import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanDealInput, dealStatus, ruleSummary, scheduleText } from "./input.ts";

type Input = Parameters<typeof cleanDealInput>[0];
const ids = { menuIds: ["m1", "m2"], categoryIds: ["c1"] };
const base = (over: Partial<Input> = {}): Input => ({
  name: "Lunch deal", kind: "PERCENT", value: 15, scope: "ORDER", menuIds: [], categoryIds: [],
  buyQty: null, getQty: null, getPercent: null, getMenuIds: [], getCategoryIds: [], maxPerOrder: null,
  code: null, membersOnly: false, minSubtotal: null, orderTypes: [], startsAt: null, endsAt: null,
  days: [], startMinute: null, endMinute: null, maxUses: null, perGuest: null, ...over,
});
const err = (over: Partial<Input>) => {
  const r = cleanDealInput(base(over), ids);
  return r.ok ? "ok" : r.error;
};

test("a plain deal is accepted and tidied", () => {
  const r = cleanDealInput(base({ name: "  Lunch deal ", code: " lunch15 ", menuIds: ["m1"], days: [1, 1, 9, 3] }), ids);
  assert.ok(r.ok);
  if (r.ok) {
    assert.equal(r.data.name, "Lunch deal");
    assert.equal(r.data.code, "LUNCH15");
    assert.deepEqual(r.data.menuIds, []); // whole order: dish lists cleared
    assert.deepEqual(r.data.days, [1, 3]);
  }
});

test("values and codes are checked", () => {
  assert.equal(err({ name: " " }), "Give the deal a name");
  assert.equal(err({ value: 0 }), "Percent off must be between 1 and 100");
  assert.equal(err({ value: 120 }), "Percent off must be between 1 and 100");
  assert.equal(err({ kind: "AMOUNT", value: 0 }), "Amount off must be more than 0");
  assert.equal(err({ code: "a b" }), "Codes use 3–20 letters, numbers or dashes");
  assert.equal(err({ startsAt: "2026-12-20T00:00:00Z", endsAt: "2026-12-19T00:00:00Z" }), "The end must be after the start");
  assert.equal(err({ startMinute: 600, endMinute: null }), "Set both a start and an end time");
  assert.equal(err({ maxUses: 0 }), "Total uses must be at least 1");
});

test("dish deals need dishes, and keep only this restaurant's ids", () => {
  assert.equal(err({ scope: "DISHES" }), "Pick at least one dish or category");
  const r = cleanDealInput(base({ scope: "DISHES", menuIds: ["m1", "other"], categoryIds: ["c1", "x"] }), ids);
  assert.ok(r.ok && r.data.menuIds.join() === "m1" && r.data.categoryIds.join() === "c1");
});

test("buy X get Y", () => {
  assert.equal(err({ kind: "BUY_X_GET_Y", buyQty: 2, getQty: 1, getPercent: 100 }), "Pick at least one dish or category");
  const ok = cleanDealInput(base({ kind: "BUY_X_GET_Y", scope: "ORDER", menuIds: ["m1"], buyQty: 2, getQty: 1, getPercent: 100 }), ids);
  assert.ok(ok.ok && ok.data.scope === "DISHES" && ok.data.value === 0);
  assert.equal(err({ kind: "BUY_X_GET_Y", menuIds: ["m1"], buyQty: 0, getQty: 1, getPercent: 100 }), "Buy and get amounts must be between 1 and 20");
  assert.equal(err({ kind: "BUY_X_GET_Y", menuIds: ["m1"], buyQty: 2, getQty: 1, getPercent: 0 }), "The get discount must be between 1 and 100%");
});

test("free delivery has no value and is delivery only", () => {
  const r = cleanDealInput(base({ kind: "FREE_DELIVERY", value: 5, orderTypes: ["TAKEAWAY"] }), ids);
  assert.ok(r.ok && r.data.value === 0 && r.data.orderTypes.join() === "DELIVERY");
});

test("status", () => {
  const now = new Date("2026-12-16T12:00:00Z");
  const d = { isActive: true, startsAt: null, endsAt: null, maxUses: null, uses: 0 };
  assert.equal(dealStatus(d, now), "Live");
  assert.equal(dealStatus({ ...d, isActive: false }, now), "Paused");
  assert.equal(dealStatus({ ...d, startsAt: new Date("2027-01-01") }, now), "Scheduled");
  assert.equal(dealStatus({ ...d, endsAt: new Date("2026-12-01") }, now), "Ended");
  assert.equal(dealStatus({ ...d, maxUses: 3, uses: 3 }, now), "Ended");
});

test("rules summary", () => {
  const s = ruleSummary(
    { scope: "DISHES", menuIds: ["m1"], categoryIds: [], minSubtotal: 25, orderTypes: ["DELIVERY"], days: [1, 2, 3, 4, 5], startMinute: 720, endMinute: 900, endsAt: null, maxUses: 100, perGuest: 1, kind: "PERCENT" },
    { m1: "Momo" },
  );
  assert.equal(s, "On Momo · Delivery only · Spend $25+ · Weekdays · 12:00–15:00 · First 100 orders · Once per guest");
  assert.equal(ruleSummary({ scope: "ORDER", menuIds: [], categoryIds: [], minSubtotal: null, orderTypes: [], days: [], startMinute: null, endMinute: null, endsAt: null, maxUses: null, perGuest: null, kind: "PERCENT" }, {}), "Whole order · Any time");
});

test("members-only deals say so first", () => {
  const s = ruleSummary({ scope: "ORDER", menuIds: [], categoryIds: [], minSubtotal: null, orderTypes: [], days: [], startMinute: null, endMinute: null, endsAt: null, maxUses: null, perGuest: null, kind: "PERCENT", membersOnly: true }, {});
  assert.equal(s, "Club members · Whole order · Any time");
});

test("schedule text for the banner", () => {
  const base = { days: [] as number[], startMinute: null, endMinute: null };
  assert.equal(scheduleText(base), null);
  assert.equal(scheduleText({ days: [1, 2, 3, 4, 5], startMinute: 720, endMinute: 900 }), "Weekdays 12:00–15:00");
  assert.equal(scheduleText({ days: [0, 6], startMinute: null, endMinute: null }), "Weekends");
  assert.equal(scheduleText({ days: [], startMinute: 1020, endMinute: 1140 }), "Daily 17:00–19:00");
});
