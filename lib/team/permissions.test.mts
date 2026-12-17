import { test } from "node:test";
import assert from "node:assert/strict";
import { BUILT_IN_ROLES, PERMISSIONS, cleanPermissions, effectivePermissions, withinStaffLimit, firstAllowedPath, PAGE_PERMISSION } from "./permissions.ts";

test("built-in roles match the spec table", () => {
  const floor = BUILT_IN_ROLES.floor.permissions;
  assert.ok(floor.includes("floor.seat") && floor.includes("bills.pay"));
  assert.ok(!floor.includes("floor.layout"));
  assert.deepEqual(BUILT_IN_ROLES.kitchen.permissions, ["orders.view", "orders.status", "kitchen.view", "kitchen.pause", "menu.availability"]);
  assert.deepEqual(BUILT_IN_ROLES.admin.permissions, PERMISSIONS);
  assert.deepEqual(BUILT_IN_ROLES.manager.permissions, PERMISSIONS.filter((p) => p !== "team.manage"));
  assert.deepEqual(BUILT_IN_ROLES.reception.permissions, ["orders.view", "floor.view", "floor.seat", "bookings.view", "bookings.manage"]);
});

test("cleanPermissions drops unknown ids and duplicates", () => {
  assert.deepEqual(cleanPermissions(["floor.seat", "x", "floor.seat", 3]), ["floor.seat"]);
  assert.deepEqual(cleanPermissions("floor.seat"), []);
  assert.deepEqual(cleanPermissions(["menu.manage", "orders.view"]), ["orders.view", "menu.manage"]);
});

test("custom roles fall back to their base role on Free", () => {
  const custom = { permissions: ["menu.manage"], basedOn: "kitchen" };
  assert.deepEqual(effectivePermissions({ role: "custom", custom }, true), ["menu.manage"]);
  assert.deepEqual(effectivePermissions({ role: "custom", custom }, false), BUILT_IN_ROLES.kitchen.permissions);
  assert.deepEqual(effectivePermissions({ role: "nope", custom: null }, true), []);
  assert.deepEqual(effectivePermissions({ role: "floor", custom: null }, false), BUILT_IN_ROLES.floor.permissions);
});

test("Free keeps the 2 earliest-joined staff", () => {
  const d = (n: number) => new Date(2026, 0, n);
  const members = [
    { id: "c", joinedAt: d(3), invitedAt: d(1) },
    { id: "invite", joinedAt: null, invitedAt: d(1) },
    { id: "a", joinedAt: d(1), invitedAt: d(1) },
    { id: "b", joinedAt: d(2), invitedAt: d(1) },
  ];
  assert.deepEqual([...withinStaffLimit(members, false)].sort(), ["a", "b"]);
  assert.equal(withinStaffLimit(members, true).size, 4);
});

test("staff land on their first allowed page", () => {
  assert.equal(firstAllowedPath(BUILT_IN_ROLES.manager.permissions), "");
  assert.equal(firstAllowedPath(BUILT_IN_ROLES.kitchen.permissions), "kitchen");
  assert.equal(firstAllowedPath(BUILT_IN_ROLES.floor.permissions), "table-status");
  assert.equal(firstAllowedPath(BUILT_IN_ROLES.reception.permissions), "table-status");
  assert.equal(firstAllowedPath(["bookings.view"]), "bookings");
  assert.equal(firstAllowedPath([]), "none");
});

test("every page maps to a permission or the owner", () => {
  assert.equal(PAGE_PERMISSION["table-status"], "floor.view");
  assert.equal(PAGE_PERMISSION["settings/plan"], "owner");
  assert.equal(PAGE_PERMISSION[""], "analytics.view");
  for (const v of Object.values(PAGE_PERMISSION)) assert.ok(v === "owner" || PERMISSIONS.includes(v));
});

import { resolveAccess } from "./permissions.ts";

const member = (over: Record<string, unknown> = {}) => ({ id: "m1", name: "Asha Rai", email: "asha@x.com", role: "floor", status: "ACTIVE", custom: null, ...over });

test("the owner gets every permission", () => {
  const a = resolveAccess({ userId: "u1", ownerId: "u1", pro: false, member: null, keeps: true });
  assert.equal(a?.kind, "owner");
  assert.equal(a?.name, "Owner");
  assert.deepEqual(a?.permissions, PERMISSIONS);
});

test("an active member gets their role", () => {
  const a = resolveAccess({ userId: "u2", ownerId: "u1", pro: true, member: member(), keeps: true });
  assert.equal(a?.kind, "staff");
  assert.equal(a?.memberId, "m1");
  assert.equal(a?.name, "Asha Rai");
  assert.equal(a?.roleName, "Floor staff");
  assert.deepEqual(a?.permissions, BUILT_IN_ROLES.floor.permissions);
  assert.equal(resolveAccess({ userId: "u2", ownerId: "u1", pro: true, member: member({ name: null }), keeps: true })?.name, "asha");
});

test("invited, disabled, over-limit and strangers get nothing", () => {
  for (const status of ["INVITED", "DISABLED"]) assert.equal(resolveAccess({ userId: "u2", ownerId: "u1", pro: true, member: member({ status }), keeps: true }), null);
  assert.equal(resolveAccess({ userId: "u2", ownerId: "u1", pro: false, member: member(), keeps: false }), null);
  assert.equal(resolveAccess({ userId: "u3", ownerId: "u1", pro: true, member: null, keeps: true }), null);
});

import { searchSections } from "./permissions.ts";

test("search only covers what the role can see", () => {
  assert.deepEqual(searchSections(BUILT_IN_ROLES.kitchen.permissions), ["orders", "menus"]);
  assert.deepEqual(searchSections(BUILT_IN_ROLES.reception.permissions), ["orders", "bookings"]);
  assert.deepEqual(searchSections(PERMISSIONS), ["orders", "bookings", "menus", "categories"]);
  assert.deepEqual(searchSections([]), []);
});
