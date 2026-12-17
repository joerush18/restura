// Run: node --test lib/customers/group.test.mts
import { test } from "node:test";
import assert from "node:assert/strict";
import { groupCustomers, phoneKey, maskPhone, segment } from "./group.ts";

type Visit = Parameters<typeof groupCustomers>[0][number];
const NOW = new Date("2026-12-15T12:00:00Z");
const day = (n: number) => new Date(NOW.getTime() - n * 86400000).toISOString();
const order = (o: Partial<Visit>): Visit => ({ kind: "order", id: Math.random().toString(36), name: "A", email: "", phone: "", at: day(1), status: "DELIVERED", amount: 10, items: [], ...o });

test("phone key ignores spaces and country prefix", () => {
  assert.equal(phoneKey("0412 345 881"), phoneKey("+61 412-345-881"));
  assert.equal(phoneKey("12"), null); // too short to identify anyone
  assert.equal(phoneKey(""), null);
});

test("records sharing an email or phone are one customer, through chains", () => {
  const c = groupCustomers([
    order({ phone: "0412345881", email: "" }),
    { kind: "booking", id: "b1", name: "Asha G", email: "ASHA@x.com ", phone: "+61412345881", at: day(2), status: "COMPLETED", guests: 2 },
    order({ email: "asha@x.com", phone: "0499999999" }),
    order({ name: "Bikash", email: "b@x.com", phone: "0433000204" }),
  ], NOW);
  assert.equal(c.length, 2);
  const asha = c.find((x) => x.email === "asha@x.com")!;
  assert.equal(asha.history.length, 3);
});

test("totals: cancelled orders don't count, no-shows are counted", () => {
  const [c] = groupCustomers([
    order({ email: "a@x.com", amount: 20 }),
    order({ email: "a@x.com", amount: 15, status: "CANCELLED" }),
    { kind: "booking", id: "b", name: "A", email: "a@x.com", phone: "", at: day(3), status: "NO_SHOW", guests: 4 },
    { kind: "booking", id: "c", name: "A", email: "a@x.com", phone: "", at: day(4), status: "COMPLETED", guests: 2 },
  ], NOW);
  assert.equal(c.spent, 20);
  assert.equal(c.orders, 1);
  assert.equal(c.visits, 2); // one order + one completed booking
  assert.equal(c.noShows, 1);
  assert.equal(c.cancelled, 1);
});

test("newest details win; favourites ranked by quantity", () => {
  const [c] = groupCustomers([
    order({ email: "a@x.com", name: "Old Name", phone: "0400000001", at: day(30), items: [{ title: "Momo", quantity: 1 }, { title: "Tea", quantity: 5 }] }),
    order({ email: "a@x.com", name: "New Name", phone: "", at: day(1), items: [{ title: "Momo", quantity: 2 }] }),
  ], NOW);
  assert.equal(c.name, "New Name");
  assert.equal(c.phone, "0400000001"); // newest non-empty
  assert.deepEqual(c.favourites, [{ title: "Tea", quantity: 5 }, { title: "Momo", quantity: 3 }]);
  assert.equal(c.lastSeen, day(1));
  assert.equal(c.history[0].at, day(1)); // newest first
});

test("records with no email or phone are not merged by name", () => {
  const c = groupCustomers([order({ name: "Walk-in" }), order({ name: "Walk-in" })], NOW);
  assert.equal(c.length, 2);
});

test("segments", () => {
  assert.equal(segment({ visits: 3, lastSeen: day(5), firstSeen: day(90) }, NOW), "regular");
  assert.equal(segment({ visits: 3, lastSeen: day(60), firstSeen: day(200) }, NOW), "lapsed");
  assert.equal(segment({ visits: 1, lastSeen: day(2), firstSeen: day(2) }, NOW), "new");
  assert.equal(segment({ visits: 1, lastSeen: day(90), firstSeen: day(90) }, NOW), "occasional");
});

test("mask phone for the list view", () => {
  assert.equal(maskPhone("0412 345 881"), "0412 ··· 881");
  assert.equal(maskPhone("12345"), "12345");
  assert.equal(maskPhone(""), "");
});

test("future bookings don't count as last seen; the next one is shown separately", () => {
  const ahead = (n: number) => new Date(NOW.getTime() + n * 86400000).toISOString();
  const [c] = groupCustomers([
    order({ email: "a@x.com", at: day(3) }),
    { kind: "booking", id: "b1", name: "A", email: "a@x.com", phone: "", at: ahead(5), status: "CONFIRMED", guests: 2 },
    { kind: "booking", id: "b2", name: "A", email: "a@x.com", phone: "", at: ahead(2), status: "PENDING", guests: 4 },
    { kind: "booking", id: "b3", name: "A", email: "a@x.com", phone: "", at: ahead(1), status: "CANCELLED", guests: 4 },
  ], NOW);
  assert.equal(c.lastSeen, day(3));
  assert.equal(c.nextBooking, ahead(2));
});

test("only future bookings: last seen falls back to the first record", () => {
  const ahead = new Date(NOW.getTime() + 86400000).toISOString();
  const [c] = groupCustomers([{ kind: "booking", id: "b", name: "A", email: "a@x.com", phone: "", at: ahead, status: "PENDING", guests: 2 }], NOW);
  assert.equal(c.lastSeen, null);
  assert.equal(c.nextBooking, ahead);
});

test("mask keeps a leading + and country code readable", () => {
  assert.equal(maskPhone("+61416293199"), "+614 ··· 199");
  assert.equal(maskPhone("+61 416 293 199"), "+614 ··· 199");
});
