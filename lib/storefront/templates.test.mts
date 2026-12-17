// Run: node --test lib/storefront/templates.test.mts
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  STOREFRONT_TEMPLATES,
  SECTION_IDS,
  CLASSIC_PALETTES,
  templateOf,
  sectionsOf,
  visibleSections,
  headlineOf,
  cleanHeadline,
  cleanHeroUrl,
  resolveLook,
  previewFrom,
} from "./templates.ts";
import { STOREFRONT_PALETTES } from "../themes.ts";

const allVisible = SECTION_IDS.map((id) => ({ id, hidden: false }));

test("templateOf keeps known ids and falls back to bistro", () => {
  assert.equal(templateOf("maison"), "maison");
  assert.equal(templateOf("nope"), "bistro");
  assert.equal(templateOf(undefined), "bistro");
});

test("ten templates, bistro and corner free", () => {
  assert.equal(STOREFRONT_TEMPLATES.length, 10);
  assert.deepEqual(STOREFRONT_TEMPLATES.filter((t) => t.plan === "FREE").map((t) => t.id), ["bistro", "corner"]);
});

test("classic palette list matches lib/themes", () => {
  assert.deepEqual([...CLASSIC_PALETTES], STOREFRONT_PALETTES.map((p) => p.id));
});

test("sectionsOf defaults to all visible in order", () => {
  assert.deepEqual(sectionsOf(null), allVisible);
  assert.deepEqual(sectionsOf("junk"), allVisible);
});

test("sectionsOf drops unknown ids, keeps first duplicate, never hides locked", () => {
  const s = sectionsOf([{ id: "gallery", hidden: true }, { id: "menu", hidden: true }, { id: "x" }, { id: "gallery", hidden: false }]);
  assert.equal(s.length, 6);
  assert.equal(s.find((x) => x.id === "gallery")?.hidden, true);
  assert.equal(s.find((x) => x.id === "menu")?.hidden, false);
  assert.ok(!s.some((x) => (x.id as string) === "x"));
});

test("visibleSections leaves out empty sections", () => {
  assert.deepEqual(visibleSections(allVisible, { favourites: 0, gallery: 0, story: false, reviews: 0 }), new Set(["menu", "visit"]));
  const hidden = sectionsOf([{ id: "reviews", hidden: true }]);
  assert.ok(!visibleSections(hidden, { favourites: 3, gallery: 3, story: true, reviews: 5 }).has("reviews"));
});

test("headlineOf falls back to the name, then a default", () => {
  assert.equal(headlineOf("  ", "Joey's kitchen"), "Joey's kitchen");
  assert.equal(headlineOf(null, null), "Our kitchen");
  assert.equal(headlineOf(" Hot momo ", "X"), "Hot momo");
});

test("cleanHeadline trims and caps at 60", () => {
  assert.equal(cleanHeadline("x".repeat(61)).ok, false);
  assert.deepEqual(cleanHeadline("  Hot momo  "), { ok: true, value: "Hot momo" });
  assert.deepEqual(cleanHeadline(""), { ok: true, value: null });
});

test("cleanHeroUrl accepts only Cloudinary https", () => {
  assert.equal(cleanHeroUrl("https://evil.com/a.jpg").ok, false);
  assert.equal(cleanHeroUrl("https://res.cloudinary.com.evil.com/a.jpg").ok, false);
  assert.equal(cleanHeroUrl("https://res.cloudinary.com/demo/image/upload/a.jpg").ok, true);
  assert.deepEqual(cleanHeroUrl(""), { ok: true, value: null });
});

test("resolveLook: Pro keeps template and palette", () => {
  assert.deepEqual(resolveLook({ storefrontTemplate: "maison", storefrontTheme: "olive" }, true), { template: "maison", palette: "olive" });
  assert.deepEqual(resolveLook({ storefrontTemplate: "maison", storefrontTheme: "template" }, true), { template: "maison", palette: "t-maison" });
});

test("resolveLook: lapsed Pro falls back to bistro in its own colours", () => {
  assert.deepEqual(resolveLook({ storefrontTemplate: "maison", storefrontTheme: "olive" }, false), { template: "bistro", palette: "tomato" });
});

test("resolveLook: free template keeps its own colours, classic palette ignored", () => {
  assert.deepEqual(resolveLook({ storefrontTemplate: "corner", storefrontTheme: "olive" }, false), { template: "corner", palette: "t-corner" });
  assert.deepEqual(resolveLook({ storefrontTemplate: "bistro", storefrontTheme: "tomato" }, false), { template: "bistro", palette: "tomato" });
});

test("resolveLook: junk values give today's look", () => {
  assert.deepEqual(resolveLook({ storefrontTemplate: 42, storefrontTheme: null }, true), { template: "bistro", palette: "tomato" });
});

test("resolveLook: preview wins, even without Pro", () => {
  assert.deepEqual(resolveLook({ storefrontTemplate: "bistro", storefrontTheme: "tomato" }, false, "pop"), { template: "pop", palette: "t-pop" });
});

test("previewFrom only for this restaurant's managers", () => {
  assert.equal(previewFrom("b1:pop", "b1", true), "pop");
  assert.equal(previewFrom("b1:pop", "b1", false), null);
  assert.equal(previewFrom("b2:pop", "b1", true), null);
  assert.equal(previewFrom("b1:zz", "b1", true), null);
  assert.equal(previewFrom(undefined, "b1", true), null);
});
