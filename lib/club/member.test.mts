// Run: node --test lib/club/member.test.mts
import { test } from "node:test";
import assert from "node:assert/strict";
import { birthdayToday, cleanClubSettings, cleanMemberInput, localDate } from "./member.ts";

test("member settings are checked", () => {
  assert.deepEqual(cleanMemberInput({ name: "  Sam  ", birthMonth: 2, birthDay: 29, marketing: true }), { ok: true, value: { name: "Sam", birthMonth: 2, birthDay: 29, marketing: true } });
  assert.deepEqual(cleanMemberInput({ name: "", birthMonth: null, birthDay: null, marketing: false }), { ok: true, value: { name: null, birthMonth: null, birthDay: null, marketing: false } });
  assert.equal(cleanMemberInput({ name: "x", birthMonth: 2, birthDay: 30, marketing: false }).ok, false);
  assert.equal(cleanMemberInput({ name: "x", birthMonth: 13, birthDay: 1, marketing: false }).ok, false);
  assert.equal(cleanMemberInput({ name: "x", birthMonth: 4, birthDay: null, marketing: false }).ok, false);
  assert.equal(cleanMemberInput({ name: "x".repeat(61), birthMonth: null, birthDay: null, marketing: false }).ok, false);
});

test("birthdays, with 29 February on the 28th in other years", () => {
  assert.equal(birthdayToday(12, 16, { year: 2026, month: 12, day: 16 }), true);
  assert.equal(birthdayToday(12, 17, { year: 2026, month: 12, day: 16 }), false);
  assert.equal(birthdayToday(2, 29, { year: 2027, month: 2, day: 28 }), true);
  assert.equal(birthdayToday(2, 29, { year: 2028, month: 2, day: 28 }), false);
  assert.equal(birthdayToday(2, 29, { year: 2028, month: 2, day: 29 }), true);
});

test("local date in the restaurant's time zone", () => {
  const t = new Date("2026-12-16T20:30:00Z");
  assert.deepEqual(localDate(t, "Asia/Kathmandu"), { year: 2026, month: 12, day: 17 });
  assert.deepEqual(localDate(t, null), { year: 2026, month: 12, day: 16 });
  assert.deepEqual(localDate(t, "Not/AZone"), { year: 2026, month: 12, day: 16 });
});

test("club settings are checked", () => {
  const ok = { clubOn: true, loyaltyOn: true, loyaltyEvery: 8, loyaltyRewardKind: "AMOUNT", loyaltyRewardValue: 10, welcomeOn: false, welcomeKind: "PERCENT", welcomeValue: 10, birthdayOn: true, birthdayKind: "FREE_DELIVERY", birthdayValue: 5 };
  const r = cleanClubSettings(ok);
  assert.ok(r.ok);
  assert.equal(r.ok && r.value.birthdayValue, 0);
  assert.equal(cleanClubSettings({ ...ok, loyaltyEvery: 2 }).ok, false);
  assert.equal(cleanClubSettings({ ...ok, loyaltyEvery: 21 }).ok, false);
  assert.equal(cleanClubSettings({ ...ok, loyaltyRewardKind: "PERCENT", loyaltyRewardValue: 120 }).ok, false);
  assert.equal(cleanClubSettings({ ...ok, welcomeValue: 0, welcomeOn: true }).ok, false);
  assert.equal(cleanClubSettings({ ...ok, loyaltyRewardKind: "BUY_X_GET_Y" }).ok, false);
});
