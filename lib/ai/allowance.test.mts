import { test } from "node:test";
import assert from "node:assert/strict";
import { aiUsageLine, allowanceMessage, canUseAi, nextReset } from "./allowance.ts";

test("free restaurant gets one menu import", () => {
  assert.deepEqual(canUseAi({ tier: "FREE", feature: "menu-import", usedThisMonth: 0, freeImportUsed: false }), { ok: true, free: true });
});

test("free import already used points to Pro", () => {
  assert.deepEqual(canUseAi({ tier: "FREE", feature: "menu-import", usedThisMonth: 0, freeImportUsed: true }), { ok: false, reason: "free-used" });
});

test("pro under the cap can import; an import costs 5", () => {
  assert.deepEqual(canUseAi({ tier: "PRO", feature: "menu-import", usedThisMonth: 195, freeImportUsed: true }), { ok: true, free: false });
  assert.deepEqual(canUseAi({ tier: "PRO", feature: "menu-import", usedThisMonth: 196, freeImportUsed: true }), { ok: false, reason: "monthly-cap" });
});

test("grace-period pro counts as pro", () => {
  assert.equal(canUseAi({ tier: "PRO_GRACE", feature: "menu-import", usedThisMonth: 0, freeImportUsed: true }).ok, true);
});

test("allowance resets on the 1st of next month", () => {
  assert.equal(nextReset(new Date("2026-12-18T10:00:00Z")).toISOString(), "2027-01-01T00:00:00.000Z");
});

test("the owner is told why, and when the allowance comes back", () => {
  const now = new Date("2026-12-18T10:00:00Z");
  assert.equal(allowanceMessage("monthly-cap", now), "You've used this month's AI allowance. It resets on 1 January.");
  assert.equal(allowanceMessage("free-used", now), "Your free import is used. Pro includes imports every month.");
});

test("the plan page says how many menu imports are left", () => {
  const now = new Date("2026-12-18T10:00:00Z");
  assert.equal(aiUsageLine({ tier: "PRO", usedThisMonth: 5, freeImportUsed: false }, now), "Menu imports: 1 used this month, 39 left. Resets 1 January.");
  assert.equal(aiUsageLine({ tier: "PRO_GRACE", usedThisMonth: 0, freeImportUsed: true }, now), "Menu imports: 0 used this month, 40 left. Resets 1 January.");
  assert.equal(aiUsageLine({ tier: "FREE", usedThisMonth: 0, freeImportUsed: false }, now), "Menu import: your 1 free import is ready to use.");
  assert.equal(aiUsageLine({ tier: "FREE", usedThisMonth: 0, freeImportUsed: true }, now), "Menu import: your free import is used. Pro includes 40 a month.");
});
