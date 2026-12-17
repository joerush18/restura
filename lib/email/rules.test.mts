// Run: node --test lib/email/rules.test.mts
import { test } from "node:test";
import assert from "node:assert/strict";
import { bookingEmailFor, cleanEmail, dedupeKey, EMAIL_KINDS, needsReminder, orderEmailFor, tomorrowIn } from "./rules.ts";

const online = (orderType: string) => ({ orderType, tableId: null });
const atTable = { orderType: "DINE_IN", tableId: "t1" };

test("new orders: email unless placed at a table", () => {
  assert.equal(orderEmailFor("created", online("TAKEAWAY")), "order-received");
  assert.equal(orderEmailFor("created", online("DINE_IN")), "order-received");
  assert.equal(orderEmailFor("created", atTable), null);
});

test("ready: pickup only", () => {
  assert.equal(orderEmailFor("READY", online("TAKEAWAY")), "order-ready");
  assert.equal(orderEmailFor("READY", online("DELIVERY")), null);
  assert.equal(orderEmailFor("READY", online("DINE_IN")), null);
});

test("cancelled and delivered skip table orders; confirmed/preparing send nothing", () => {
  assert.equal(orderEmailFor("CANCELLED", atTable), null);
  assert.equal(orderEmailFor("CANCELLED", online("DELIVERY")), "order-cancelled");
  assert.equal(orderEmailFor("DELIVERED", online("TAKEAWAY")), "review-request");
  assert.equal(orderEmailFor("DELIVERED", atTable), null);
  assert.equal(orderEmailFor("CONFIRMED", online("TAKEAWAY")), null);
  assert.equal(orderEmailFor("PREPARING", online("TAKEAWAY")), null);
});

test("booking events", () => {
  assert.deepEqual(bookingEmailFor("created"), ["booking-received", "owner-booking-request"]);
  assert.deepEqual(bookingEmailFor("CONFIRMED"), ["booking-confirmed"]);
  assert.deepEqual(bookingEmailFor("CANCELLED"), ["booking-cancelled"]);
  assert.deepEqual(bookingEmailFor("COMPLETED"), ["review-request"]);
  assert.deepEqual(bookingEmailFor("SEATED"), []);
  assert.deepEqual(bookingEmailFor("NO_SHOW"), []);
});

test("every kind has a label and hint", () => {
  assert.equal(EMAIL_KINDS.length, 10);
  for (const k of EMAIL_KINDS) assert.ok(k.label && k.hint, k.id);
});

test("duplicate keys", () => {
  assert.equal(dedupeKey("order-ready", "o1"), "order-ready:o1");
  assert.equal(dedupeKey("booking-reminder", "b1", new Date("2026-12-24T00:00:00Z")), "booking-reminder:b1:2026-12-24");
});

test("cleanEmail", () => {
  assert.equal(cleanEmail(" A@B.co "), "a@b.co");
  assert.equal(cleanEmail("nope"), null);
  assert.equal(cleanEmail(""), null);
  assert.equal(cleanEmail("a b@c.de"), null);
});

test("reminders only for confirmed bookings made a day or more ahead, for tomorrow", () => {
  const tomorrow = new Date("2026-12-18T00:00:00Z");
  const b = (status: string, createdAt: string, bookingDate = "2026-12-18T00:00:00Z") => ({
    status, createdAt: new Date(createdAt), bookingDate: new Date(bookingDate),
  });
  assert.equal(needsReminder(b("CONFIRMED", "2026-12-15T10:00:00Z"), tomorrow), true);
  assert.equal(needsReminder(b("CONFIRMED", "2026-12-17T19:00:00Z"), tomorrow), false);
  assert.equal(needsReminder(b("PENDING", "2026-12-15T10:00:00Z"), tomorrow), false);
  assert.equal(needsReminder(b("CONFIRMED", "2026-12-10T10:00:00Z", "2026-12-20T00:00:00Z"), tomorrow), false);
});

test("tomorrow in the restaurant's time zone", () => {
  const now = new Date("2026-12-16T20:00:00Z"); // 7am on the 17th in Sydney
  assert.equal(tomorrowIn("Australia/Sydney", now).toISOString(), "2026-12-18T00:00:00.000Z");
  assert.equal(tomorrowIn(null, now).toISOString(), "2026-12-17T00:00:00.000Z");
  assert.equal(tomorrowIn("Not/AZone", now).toISOString(), "2026-12-17T00:00:00.000Z");
});
