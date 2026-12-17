// Run: node --test lib/storefront/palettes.test.mts
// Every website palette in app/globals.css must keep its text readable (WCAG contrast).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { STOREFRONT_TEMPLATES, ownPalette } from "./templates.ts";

const css = readFileSync(new URL("../../app/globals.css", import.meta.url), "utf8");

function blocks(): Map<string, Record<string, string>> {
  const out = new Map<string, Record<string, string>>();
  for (const m of css.matchAll(/\[data-palette="([\w-]+)"\]\s*\{([^}]*)\}/g)) {
    const vars: Record<string, string> = {};
    for (const v of m[2].matchAll(/--([\w-]+):\s*([^;]+);/g)) vars[v[1]] = v[2].trim();
    out.set(m[1], vars);
  }
  return out;
}

function luminance(hsl: string): number {
  const [h, s, l] = hsl.replace(/%/g, "").split(/\s+/).map(Number);
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const c = l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(0) + 0.7152 * f(8) + 0.0722 * f(4);
}

const contrast = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

const PAIRS: [string, string, number][] = [
  ["foreground", "background", 7],
  ["primary-foreground", "primary", 4.5],
  ["muted-foreground", "background", 4.5],
  ["card-foreground", "card", 4.5],
  ["muted-foreground", "card", 4.5],
  ["night-foreground", "night", 4.5],
  ["night-muted", "night", 4.5],
  ["night-accent", "night", 4.5],
];

const all = blocks();

test("every template has its own palette", () => {
  for (const t of STOREFRONT_TEMPLATES) assert.ok(all.has(ownPalette(t.id)), `missing palette ${ownPalette(t.id)}`);
});

test("every palette is readable", () => {
  for (const [id, vars] of all) {
    for (const [fg, bg, min] of PAIRS) {
      assert.ok(vars[fg] && vars[bg], `${id}: --${fg} or --${bg} missing`);
      const c = contrast(vars[fg], vars[bg]);
      assert.ok(c >= min, `${id}: --${fg} on --${bg} is ${c.toFixed(2)}, needs ${min}`);
    }
  }
});
