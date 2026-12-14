// Run: node --test lib/notifications/content.test.mts
import { test } from "node:test";
import assert from "node:assert/strict";
import { orderNote, bookingNote, cancelledNote, reviewNote } from "./content.ts";

test("order: where it goes, what's in it, total", () => {
  const n = orderNote({
    orderType: "DINE_IN", tableName: "Table 4", customerName: "Saroj Aryal", total: 71.4,
    items: [{ title: "Jhol Momo", quantity: 2 }, { title: "Masala Chiya", quantity: 1 }],
  });
  assert.equal(n.title, "New order · Table 4");
  assert.equal(n.body, "2× Jhol Momo, Masala Chiya · $71.40 · Saroj");
});
test("order: long baskets are summarised", () => {
  const items = ["A", "B", "C", "D", "E"].map((title) => ({ title, quantity: 1 }));
  const n = orderNote({ orderType: "TAKEAWAY", tableName: null, customerName: "Jo", total: 10, items });
  assert.equal(n.title, "New order · Pickup");
  assert.equal(n.body, "A, B, C +2 more · $10.00 · Jo");
});
test("booking: when, how many, who", () => {
  const n = bookingNote({ date: new Date(Date.UTC(2026, 11, 19)), startTime: "19:30", numberOfGuests: 4, customerName: "Saroj Aryal" });
  assert.equal(n.title, "Booking request · 4 guests");
  assert.equal(n.body, "Sat 19 Dec, 7:30 pm · Saroj");
});
test("booking: one guest", () => {
  assert.equal(bookingNote({ date: new Date(Date.UTC(2026, 11, 19)), startTime: "12:00", numberOfGuests: 1, customerName: "A" }).title, "Booking request · 1 guest");
});
test("auto-cancelled order explains why", () => {
  const n = cancelledNote({ orderNumber: "ORD-1-E30CF0508A", customerName: "Saroj Aryal", minutes: 10 });
  assert.equal(n.title, "Order auto-cancelled");
  assert.equal(n.body, "#E30CF0508A for Saroj wasn't accepted within 10 minutes.");
});
test("review: stars and a short quote", () => {
  const n = reviewNote({ rating: 5, comment: "Best momo in town, the jhol was perfect and staff lovely", customerName: "Mina K" });
  assert.equal(n.title, "New review · ★★★★★");
  assert.equal(n.body, "“Best momo in town, the jhol was perfect and…” · Mina");
});
