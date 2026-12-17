// Run: node --test lib/floor/floor.test.mts
import { test } from "node:test";
import assert from "node:assert/strict";
import { tableShape, toMin, pickTable, bookingStart, tableState } from "./floor.ts";

test("shape follows seats", () => {
  assert.equal(tableShape(2), "round");
  assert.equal(tableShape(4), "square");
  assert.equal(tableShape(5), "long");
});

test("HH:MM to minutes", () => {
  assert.equal(toMin("19:30"), 1170);
  assert.equal(toMin("bad"), NaN);
});

const tables = [
  { id: "t8", capacity: 8 },
  { id: "t2", capacity: 2 },
  { id: "t4a", capacity: 4 },
  { id: "t4b", capacity: 4 },
];
test("picks the smallest table that fits", () => {
  assert.equal(pickTable(tables, [], { guests: 3, startMin: 1140, endMin: 1230 }), "t4a");
  assert.equal(pickTable(tables, [], { guests: 2, startMin: 1140, endMin: 1230 }), "t2");
});
test("skips tables already booked at an overlapping time", () => {
  const taken = [{ tableId: "t4a", startMin: 1170, endMin: 1260 }];
  assert.equal(pickTable(tables, taken, { guests: 3, startMin: 1140, endMin: 1230 }), "t4b");
});
test("back-to-back bookings don't clash", () => {
  const taken = [{ tableId: "t4a", startMin: 1050, endMin: 1140 }];
  assert.equal(pickTable(tables, taken, { guests: 3, startMin: 1140, endMin: 1230 }), "t4a");
});
test("no table fits → null", () => {
  assert.equal(pickTable(tables, [], { guests: 9, startMin: 1140, endMin: 1230 }), null);
});

test("booking start as a real instant, using the dashboard's timezone offset", () => {
  // 19 Dec 19:30 in Sydney summer (UTC+11 → getTimezoneOffset() = -660) is 08:30 UTC.
  const d = bookingStart(new Date(Date.UTC(2026, 11, 19)), "19:30", -660);
  assert.equal(d.toISOString(), "2026-12-19T08:30:00.000Z");
});

const NOW = new Date("2026-12-19T08:00:00Z");
const min = (m: number) => new Date(NOW.getTime() + m * 60_000);
test("free by default", () => {
  assert.equal(tableState({ manual: null, activeOrder: null, lastDoneAt: null, nextBooking: null }, NOW).state, "free");
});
test("seated by hand shows since when", () => {
  const s = tableState({ manual: { status: "OCCUPIED", since: min(-30) }, activeOrder: null, lastDoneAt: null, nextBooking: null }, NOW);
  assert.equal(s.state, "seated");
  assert.equal(s.since?.getTime(), min(-30).getTime());
});
test("an active dine-in order seats the table", () => {
  const s = tableState({ manual: null, activeOrder: { createdAt: min(-12) }, lastDoneAt: null, nextBooking: null }, NOW);
  assert.equal(s.state, "seated");
});
test("needs clearing by hand, or after the last order finished", () => {
  assert.equal(tableState({ manual: { status: "CLEANING", since: min(-2) }, activeOrder: null, lastDoneAt: null, nextBooking: null }, NOW).state, "clearing");
  assert.equal(tableState({ manual: null, activeOrder: null, lastDoneAt: min(-10), nextBooking: null }, NOW).state, "clearing");
});
test("marking a table ready after the order finished frees it", () => {
  const s = tableState({ manual: { status: "AVAILABLE", since: min(-5) }, activeOrder: null, lastDoneAt: min(-10), nextBooking: null }, NOW);
  assert.equal(s.state, "free");
});
test("a finished order from hours ago doesn't need clearing", () => {
  assert.equal(tableState({ manual: null, activeOrder: null, lastDoneAt: min(-200), nextBooking: null }, NOW).state, "free");
});
test("reserved when a booking starts within 60 min", () => {
  assert.equal(tableState({ manual: null, activeOrder: null, lastDoneAt: null, nextBooking: { start: min(45) } }, NOW).state, "reserved");
  assert.equal(tableState({ manual: null, activeOrder: null, lastDoneAt: null, nextBooking: { start: min(90) } }, NOW).state, "free");
});
test("seated beats reserved", () => {
  const s = tableState({ manual: { status: "OCCUPIED", since: min(-5) }, activeOrder: null, lastDoneAt: null, nextBooking: { start: min(20) } }, NOW);
  assert.equal(s.state, "seated");
});
test("guests left after ordering: needs clearing, even if the order was never marked served", () => {
  const s = tableState({ manual: { status: "CLEANING", since: min(-1) }, activeOrder: { createdAt: min(-6) }, lastDoneAt: null, nextBooking: null }, NOW);
  assert.equal(s.state, "clearing");
});
test("table marked ready after an unserved order: free", () => {
  const s = tableState({ manual: { status: "AVAILABLE", since: min(-1) }, activeOrder: { createdAt: min(-20) }, lastDoneAt: null, nextBooking: null }, NOW);
  assert.equal(s.state, "free");
});
test("a new order after the table was cleared seats it again", () => {
  const s = tableState({ manual: { status: "AVAILABLE", since: min(-10) }, activeOrder: { createdAt: min(-2) }, lastDoneAt: null, nextBooking: null }, NOW);
  assert.equal(s.state, "seated");
});
