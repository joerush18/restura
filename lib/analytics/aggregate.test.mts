// Run: node --test lib/analytics/aggregate.test.mts  (Node 22.6+ strips TS types)
import { test } from "node:test";
import assert from "node:assert/strict";
import { aggregate, periodRange } from "./aggregate.ts";

// Derived here: the lint rule misreads a type-only import in .mts tests as unused.
type OrderRow = Parameters<typeof aggregate>[0]["current"][number];

const NOW = new Date("2026-12-15T12:00:00Z");
const order = (o: Partial<OrderRow> = {}): OrderRow => ({
  createdAt: new Date("2026-12-14T10:00:00Z"),
  total: 10,
  status: "DELIVERED",
  orderType: "DELIVERY",
  customerEmail: null,
  customerPhone: null,
  items: [],
  ...o,
});
const run = (current: OrderRow[], previous: OrderRow[] = [], period: "today" | "7d" = "7d") =>
  aggregate({ period, tzOffsetMin: 0, now: NOW, current, previous, ratings: [], prevRatings: [] });

test("excludes cancelled", () => {
  const a = run([order({ total: 40 }), order({ total: 60, status: "CANCELLED" })]);
  assert.equal(a.kpis.revenue.value, 40);
  assert.equal(a.kpis.orders.value, 1);
});

test("change vs previous", () => {
  assert.equal(run([order({ total: 150 })], [order({ total: 100 })]).kpis.revenue.change, 0.5);
  assert.equal(run([order({ total: 150 })]).kpis.revenue.change, null);
});

test("empty period has no NaN", () => {
  const a = run([]);
  assert.equal(a.kpis.aov.value, 0);
  assert.equal(a.repeatRate, null);
  assert.ok(a.trend.every((t) => t.revenue === 0));
  assert.ok(!JSON.stringify(a).includes("NaN"));
  assert.ok(Object.values(a.kpis).every((k) => k.value === 0 || Number.isFinite(k.value)));
});

test("repeat customers are case-insensitive", () => {
  const a = run([
    order({ customerEmail: "A@x.com" }),
    order({ customerEmail: "a@x.com" }),
    order({ customerEmail: "b@x.com" }),
  ]);
  assert.equal(a.repeatRate, 0.5);
});

test("uncategorised items are kept", () => {
  const a = run([order({ items: [{ quantity: 1, total: 10, title: "X", category: null }] })]);
  assert.deepEqual(a.categories, [{ name: "Uncategorised", revenue: 10 }]);
});

test("trend buckets", () => {
  assert.equal(run([]).trend.length, 7);
  assert.equal(run([], [], "today").trend.length, 24);
});

test("order lands in its local day/hour bucket", () => {
  // 2026-12-14 23:30 UTC is 2026-12-15 10:30 in Sydney (UTC+11, getTimezoneOffset = -660)
  const a = aggregate({
    period: "today",
    tzOffsetMin: -660,
    now: NOW,
    current: [order({ createdAt: new Date("2026-12-14T23:30:00Z"), total: 30 })],
    previous: [],
    ratings: [],
    prevRatings: [],
  });
  assert.equal(a.trend[10].revenue, 30);
  assert.equal(a.hours[10].orders, 1);
});

test("kept is 25% of revenue", () => {
  assert.equal(run([order({ total: 100 })]).kept, 25);
});

test("top dishes sorted by quantity, max 5", () => {
  const items = ["a", "b", "c", "d", "e", "f"].map((title, i) => ({ quantity: i + 1, total: 1, title, category: "C" }));
  const a = run([order({ items })]);
  assert.equal(a.topDishes.length, 5);
  assert.equal(a.topDishes[0].title, "f");
});

test("periodRange: today starts at local midnight; previous is the same span yesterday", () => {
  const r = periodRange("today", NOW, -660); // Sydney: 2026-12-15 23:00 local
  assert.equal(r.start.toISOString(), "2026-12-14T13:00:00.000Z");
  assert.equal(r.prevStart.toISOString(), "2026-12-13T13:00:00.000Z");
  assert.equal(r.prevEnd.toISOString(), "2026-12-14T12:00:00.000Z");
});

test("periodRange: 7d is the last 7 whole local days", () => {
  const r = periodRange("7d", NOW, 0);
  assert.equal(r.start.toISOString(), "2026-12-09T00:00:00.000Z");
  assert.equal(r.prevStart.toISOString(), "2026-12-02T00:00:00.000Z");
  assert.equal(r.prevEnd.toISOString(), "2026-12-08T12:00:00.000Z");
});
