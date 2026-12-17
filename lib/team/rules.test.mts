import { test } from "node:test";
import assert from "node:assert/strict";
import { normalEmail, matchInviteEmail, canManageMember, canInvite, newInviteToken, hashToken, maskEmail } from "./rules.ts";

const owner = { kind: "owner", permissions: ["team.manage"] } as const;
const admin = { kind: "staff", permissions: ["team.manage"] } as const;
const manager = { kind: "staff", permissions: ["orders.view"] } as const;

test("emails match whatever the case or spaces", () => {
  assert.equal(normalEmail("  Asha@X.COM "), "asha@x.com");
  assert.equal(matchInviteEmail(" Asha@X.com ", [{ emailAddress: "asha@x.com", verified: true }]), true);
  assert.equal(matchInviteEmail("asha@x.com", [{ emailAddress: "other@x.com", verified: true }, { emailAddress: "ASHA@x.com", verified: true }]), true);
});

test("an unverified email never matches an invite", () => {
  assert.equal(matchInviteEmail("asha@x.com", [{ emailAddress: "asha@x.com", verified: false }]), false);
  assert.equal(matchInviteEmail("asha@x.com", []), false);
});

test("only the owner manages admins; nobody touches the owner", () => {
  assert.equal(canManageMember(owner, { role: "admin", isOwner: false }, "admin"), true);
  assert.equal(canManageMember(owner, null, "admin"), true);
  assert.equal(canManageMember(admin, { role: "admin", isOwner: false }), false);
  assert.equal(canManageMember(admin, null, "admin"), false);
  assert.equal(canManageMember(admin, { role: "floor", isOwner: false }, "admin"), false);
  assert.equal(canManageMember(admin, { role: "floor", isOwner: false }, "kitchen"), true);
  assert.equal(canManageMember(admin, { role: "floor", isOwner: true }), false);
  assert.equal(canManageMember(owner, { role: "owner", isOwner: true }), false);
  assert.equal(canManageMember(manager, { role: "floor", isOwner: false }, "kitchen"), false);
});

test("Free allows 2 staff, Pro any number", () => {
  assert.deepEqual(canInvite(1, false), { ok: true });
  const full = canInvite(2, false);
  assert.equal(full.ok, false);
  assert.equal(!full.ok && full.message, "Free includes 2 staff. Upgrade to Pro to add more.");
  assert.deepEqual(canInvite(40, true), { ok: true });
});

test("invite tokens are random, hashed and last 7 days", () => {
  const now = new Date("2026-12-17T10:00:00Z");
  const a = newInviteToken(now);
  const b = newInviteToken(now);
  assert.match(a.token, /^[0-9a-f]{64}$/);
  assert.notEqual(a.token, b.token);
  assert.equal(a.hash, hashToken(a.token));
  assert.notEqual(a.hash, a.token);
  assert.equal(a.expires.getTime() - now.getTime(), 7 * 86_400_000);
});

test("a masked email hints at the address without showing it", () => {
  assert.equal(maskEmail("asha@x.com"), "a***@x.com");
});
