// Run: node --test lib/club/stamps.test.mts
import { test } from "node:test";
import assert from "node:assert/strict";
import { newMilestone, stampsFor } from "./stamps.ts";

test("stamps are delivered orders mod every", () => {
  assert.deepEqual(stampsFor(0, 8), { stamps: 0, every: 8, toGo: 8 });
  assert.deepEqual(stampsFor(11, 8), { stamps: 3, every: 8, toGo: 5 });
  assert.deepEqual(stampsFor(16, 8), { stamps: 0, every: 8, toGo: 8 });
});

test("a milestone is crossed once", () => {
  assert.equal(newMilestone(7, 8, 8), 1);
  assert.equal(newMilestone(8, 8, 8), null);
  assert.equal(newMilestone(15, 16, 8), 2);
  assert.equal(newMilestone(3, 5, 8), null);
  assert.equal(newMilestone(0, 0, 8), null);
});
