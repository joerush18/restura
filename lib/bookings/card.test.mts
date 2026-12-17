// Run: node --test lib/bookings/card.test.mts
import { test } from "node:test";
import assert from "node:assert/strict";
import { nextSteps, whenLabel } from "./card.ts";

// Booking dates are stored as UTC midnight of the booked day.
const now = new Date(2026, 11, 16, 15, 0); // Dec 16, 3 pm local
test("today / tomorrow / yesterday", () => {
  assert.equal(whenLabel("2026-12-16T00:00:00.000Z", now), "Today");
  assert.equal(whenLabel("2026-12-17T00:00:00.000Z", now), "Tomorrow");
  assert.equal(whenLabel("2026-12-15T00:00:00.000Z", now), "Yesterday");
});
test("further away counts days", () => {
  assert.equal(whenLabel("2026-12-20T00:00:00.000Z", now), "In 4 days");
  assert.equal(whenLabel("2026-12-10T00:00:00.000Z", now), "6 days ago");
});
test("crosses a month and year", () => {
  assert.equal(whenLabel("2027-01-01T00:00:00.000Z", now), "In 16 days");
});
test("each status offers only the moves that make sense next", () => {
  assert.deepEqual(nextSteps("PENDING").map((s) => s.status), ["CONFIRMED", "CANCELLED"]);
  assert.deepEqual(nextSteps("CONFIRMED").map((s) => s.status), ["SEATED", "NO_SHOW", "CANCELLED"]);
  assert.deepEqual(nextSteps("SEATED").map((s) => s.status), ["COMPLETED"]);
  for (const done of ["COMPLETED", "CANCELLED", "NO_SHOW"]) assert.deepEqual(nextSteps(done), []);
});
test("exactly one main action when there is any", () => {
  for (const s of ["PENDING", "CONFIRMED", "SEATED"]) assert.equal(nextSteps(s).filter((x) => x.main).length, 1);
});
