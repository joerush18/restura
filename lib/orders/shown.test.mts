import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

// Orders awaiting payment must never show up anywhere in the dashboard. Every order lookup has to
// either use SHOWN / COUNTED (lib/orders/shown.ts) or filter to statuses that exclude it.
const ROOT = new URL("../../", import.meta.url).pathname;
const ALLOWED = new Set(["actions/track/action.ts"]); // the tracker must find it to say "Confirming your payment"
const OK = /SHOWN|COUNTED|AWAITING_PAYMENT|status:\s*"(PENDING|DELIVERED|READY|CONFIRMED|PREPARING)"|status:\s*\{\s*in:|status: "AWAITING|id: orderId|where: \{ id(:|,|\s*\})/;

function files(dir: string): string[] {
  return readdirSync(join(ROOT, dir)).flatMap((f) => {
    const p = join(dir, f);
    return statSync(join(ROOT, p)).isDirectory() ? files(p) : /\.tsx?$/.test(f) ? [p] : [];
  });
}

/** The text of the call up to its closing bracket (SQL: up to the closing backtick). */
function callText(src: string, from: number): string {
  if (src[from - 1] !== "(") return src.slice(from, src.indexOf("`", from));
  let depth = 1;
  for (let i = from; i < src.length; i++) {
    if (src[i] === "(") depth++;
    else if (src[i] === ")" && --depth === 0) return src.slice(from, i);
  }
  return src.slice(from);
}

test("every order lookup hides orders awaiting payment", () => {
  const bad: string[] = [];
  for (const f of [...files("actions"), ...files("services")]) {
    if (ALLOWED.has(f)) continue;
    const src = readFileSync(join(ROOT, f), "utf8");
    for (const m of src.matchAll(/\.order\.(findMany|count|groupBy|aggregate|findFirst)\(|FROM "orders"/g)) {
      const after = callText(src, m.index! + m[0].length);
      if (!OK.test(after)) bad.push(`${f}:${src.slice(0, m.index).split("\n").length}`);
    }
  }
  assert.deepEqual(bad, []);
});
