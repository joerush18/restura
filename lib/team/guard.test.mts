// Source scan: every dashboard action checks staff access, and the owner-only check is used only where it should be.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

function files(dir: string, keep: RegExp): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? files(p, keep) : keep.test(p) ? [p] : [];
  });
}

const CHECK = /\b(assertCan|allowed|requireAccess|getAccess)\(/;
// Public or self-service actions: anyone may call them.
const OPEN = new Set(["actions/business/action.ts:createBusiness", "actions/track/action.ts:trackOrder", "actions/team/action.ts:joinTeam"]);

test("every exported action checks staff access", () => {
  const missing: string[] = [];
  for (const f of files("actions", /\.ts$/)) {
    if (f.startsWith("actions/admin/")) continue; // Restura staff only, checked by isAdmin
    const owner = /^actions\/(payments|plan)\//.test(f);
    const s = readFileSync(f, "utf8");
    const parts = s.split(/^(?=(?:export )?(?:async )?function |export const |const )/m);
    const guard = owner ? /\b(isOwner|requireOwner)\(/ : CHECK;
    const helpers: string[] = [];
    for (const p of parts) {
      const n = p.match(/^(?:export )?(?:async )?function (\w+)/)?.[1];
      if (n && guard.test(p)) helpers.push(n);
    }
    for (const p of parts) {
      const name = p.match(/^export async function (\w+)/)?.[1];
      if (!name || OPEN.has(`${f}:${name}`)) continue;
      if (guard.test(p) || helpers.some((h) => h !== name && new RegExp(`\\b${h}\\(`).test(p))) continue;
      missing.push(`${f}:${name}`);
    }
  }
  assert.deepEqual(missing, []);
});

test("the owner-only check is used only for plan, payments and the auth helpers", () => {
  const allowed = /^(actions\/(payments|plan)\/|lib\/auth\/|app\/\(dashboard\)\/\[restaurantId\]\/\(routes\)\/settings\/(plan|payments)\/)/;
  const used = ["actions", "app", "components", "services", "lib"]
    .flatMap((d) => files(d, /\.tsx?$/))
    .filter((f) => !allowed.test(f) && /\b(isOwner|requireOwner)\(/.test(readFileSync(f, "utf8")));
  assert.deepEqual(used, []);
});

test("no page or action compares ownerId by hand", () => {
  const used = ["actions", "app", "components"]
    .flatMap((d) => files(d, /\.tsx?$/))
    .filter((f) => /ownerId\s*!==\s*userId|ownerId\s*===\s*userId/.test(readFileSync(f, "utf8")));
  assert.deepEqual(used, []);
});
