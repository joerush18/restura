// Run: node --test lib/plans/features.test.mts
import { test } from "node:test";
import assert from "node:assert/strict";
import { can, daysLeft, FEATURES, planOf, PRO_EMAIL_KINDS } from "./features.ts";

const now = new Date("2026-12-16T12:00:00Z");
const day = 86_400_000;
const pro = (until: number | null) => ({ plan: "PRO" as const, planUntil: until === null ? null : new Date(now.getTime() + until * day) });
const free = { plan: "FREE" as const, planUntil: null };

test("plan tiers", () => {
  assert.equal(planOf(pro(null), now), "PRO");
  assert.equal(planOf(pro(1), now), "PRO");
  assert.equal(planOf(pro(0), now), "PRO_GRACE"); // ends exactly now
  assert.equal(planOf(pro(-3), now), "PRO_GRACE");
  assert.equal(planOf(pro(-7.01), now), "FREE");
  assert.equal(planOf(pro(-8), now), "FREE");
  assert.equal(planOf(free, now), "FREE");
});

test("can: everything but plain Free", () => {
  assert.equal(can(pro(null), "analytics", now), true);
  assert.equal(can(pro(-3), "floor", now), true);
  assert.equal(can(pro(-8), "floor", now), false);
  assert.equal(can(free, "themes", now), false);
});

test("days left", () => {
  assert.equal(daysLeft(pro(14), now), 14);
  assert.equal(daysLeft(pro(0.5), now), 1);
  assert.equal(daysLeft(pro(-3), now), 4); // grace: 7 - 3
  assert.equal(daysLeft(pro(null), now), null);
  assert.equal(daysLeft(free, now), null);
});

test("every feature explains itself", () => {
  assert.ok(FEATURES.length >= 7);
  for (const f of FEATURES) assert.ok(f.name && f.pitch && f.perks.length >= 2, f.id);
  assert.deepEqual(PRO_EMAIL_KINDS, ["booking-reminder", "review-request", "reward-ready"]);
});

test("deals are Pro", () => {
  assert.ok(FEATURES.some((f) => f.id === "deals"), "deals is listed");
  assert.equal(can(free, "deals", now), false);
  assert.equal(can(pro(null), "deals", now), true);
});

test("the club is Pro and its reward email is Pro", () => {
  assert.ok(FEATURES.some((f) => f.id === "club"), "club is listed");
  assert.equal(can(free, "club", now), false);
  assert.equal(can(pro(null), "club", now), true);
  assert.ok(PRO_EMAIL_KINDS.includes("reward-ready"));
  assert.ok(!PRO_EMAIL_KINDS.includes("club-code"));
});
