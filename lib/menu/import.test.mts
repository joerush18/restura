import { test } from "node:test";
import assert from "node:assert/strict";
import { checkImport, parseAnswer, toDrafts } from "./import.ts";

type DraftCategory = Parameters<typeof checkImport>[0][number];
type Answer = Parameters<typeof toDrafts>[0];

const ids = () => {
  let n = 0;
  return () => `id${++n}`;
};
const dish = (o: Record<string, unknown> = {}) => ({ title: "Lamb Curry", description: "Slow cooked", written_description: "", same_as: "", price: 24, options: [], ...o });
const answer = (dishes: unknown[], name = "mains") => ({ categories: [{ name, dishes }], notes: [] }) as Answer;
const none = { categories: [], dishTitles: [] };

test("matches an existing category ignoring case", () => {
  const r = toDrafts(answer([dish()]), { categories: [{ id: "c1", title: "Mains" }], dishTitles: [] }, ids());
  assert.equal(r.categories[0].existingId, "c1");
});

test("a new category name is tidied", () => {
  const r = toDrafts(answer([dish()], "  small plates "), none, ids());
  assert.deepEqual([r.categories[0].name, r.categories[0].existingId], ["Small plates", null]);
});

test("a missing price is flagged and left empty", () => {
  const d = toDrafts(answer([dish({ price: null })]), none, ids()).categories[0].dishes[0];
  assert.deepEqual([d.price, d.flags, d.ticked], ["", ["no-price"], true]);
});

test("a dish already on the menu is unticked", () => {
  const d = toDrafts(answer([dish()]), { categories: [], dishTitles: ["lamb curry"] }, ids()).categories[0].dishes[0];
  assert.deepEqual([d.ticked, d.flags], [false, ["duplicate"]]);
});

test("valid option groups get ids; broken ones are dropped and flagged", () => {
  const ok = { name: "Size", min: 1, max: 1, choices: [{ name: "Regular", price: 0 }, { name: "Large", price: 4 }] };
  const bad = { name: "Extras", min: 1, max: 3, choices: [{ name: "Raita", price: 2 }] };
  const d = toDrafts(answer([dish({ options: [ok, bad] })]), none, ids()).categories[0].dishes[0];
  assert.equal(d.options.length, 1);
  assert.ok(d.options[0].id && d.options[0].choices.every((c) => c.id));
  assert.deepEqual(d.flags, ["options-dropped"]);
});

test("dishes past 150 come back unticked", () => {
  const many = Array.from({ length: 152 }, (_, i) => dish({ title: `Dish ${i}` }));
  const all = toDrafts(answer(many), none, ids()).categories[0].dishes;
  assert.deepEqual([all[149].ticked, all[150].ticked, all[150].flags], [true, false, ["over-limit"]]);
});

test("parseAnswer rejects junk and empty menus", () => {
  assert.equal(parseAnswer({ nope: 1 }), null);
  assert.equal(parseAnswer({ categories: [], notes: [] }), null);
  assert.equal(parseAnswer({ categories: [{ name: "Mains", dishes: [] }], notes: [] }), null);
  assert.ok(parseAnswer(answer([dish()])));
});

const draft = (o: Partial<DraftCategory["dishes"][number]> = {}): DraftCategory[] => [
  { name: "Mains", existingId: "not-mine", dishes: [{ key: "k", title: " Lamb ", description: "", price: "24", options: [], ticked: true, flags: [], ...o }] },
];

test("checkImport re-checks prices and drops categories that aren't ours", () => {
  assert.equal(checkImport(draft({ price: "abc" }), new Set(["c1"])).ok, false);
  assert.equal(checkImport(draft({ price: "" }), new Set(["c1"])).ok, false);
  const r = checkImport(draft(), new Set(["c1"]));
  assert.ok(r.ok);
  if (r.ok) assert.deepEqual([r.categories[0].existingId, r.categories[0].dishes[0].dish.title, r.count], [null, "Lamb", 1]);
});

test("checkImport skips unticked dishes and refuses an empty import", () => {
  assert.equal(checkImport(draft({ ticked: false, price: "abc" }), new Set()).ok, false);
  assert.equal(checkImport([], new Set()).ok, false);
});

test("checkImport refuses more than 150 dishes and bad option groups", () => {
  const big: DraftCategory[] = [{ name: "Mains", existingId: null, dishes: Array.from({ length: 151 }, (_, i) => ({ key: `${i}`, title: `D${i}`, description: "", price: "5", options: [], ticked: true, flags: [] })) }];
  assert.equal(checkImport(big, new Set()).ok, false);
  const badGroup = { id: "g", name: "Size", min: 2, max: 2, choices: [{ id: "a", name: "A", price: 0 }] };
  assert.equal(checkImport(draft({ options: [badGroup] }), new Set()).ok, false);
});

test("shouted section names are tidied; mixed case is kept", () => {
  const out = toDrafts({ categories: [{ name: "STARTERS", dishes: [dish()] }, { name: "BBQ & Grill", dishes: [dish({ title: "Ribs" })] }], notes: [] } as Answer, { categories: [], dishTitles: [] }, () => "id");
  assert.deepEqual(out.categories.map((c) => c.name), ["Starters", "BBQ & Grill"]);
});

test("a written description fills only an empty one, and is flagged for checking", () => {
  const out = toDrafts(answer([dish({ description: "", written_description: "Tender lamb in a rich curry" }), dish({ title: "Dal", written_description: "Should not replace" })]), none, () => "id");
  const [written, printed] = out.categories[0].dishes;
  assert.equal(written.description, "Tender lamb in a rich curry");
  assert.ok(written.flags.includes("written"));
  assert.equal(printed.description, "Slow cooked");
  assert.ok(!printed.flags.includes("written"));
});

test("a written description that just repeats the dish name is dropped", () => {
  const out = toDrafts(answer([dish({ title: "Egg Bhurji", description: "", written_description: "A satisfying serving of Egg Bhurji." })]), none, () => "id");
  const [d] = out.categories[0].dishes;
  assert.equal(d.description, "");
  assert.ok(!d.flags.includes("written"));
});

test("spacing and punctuation don't hide a dish you already have", () => {
  const out = toDrafts(answer([dish({ title: "Chowmein" }), dish({ title: "Veg. Momo" })]), { categories: [], dishTitles: ["Chow mein", "Veg Momo"] }, () => "id");
  for (const d of out.categories[0].dishes) {
    assert.ok(d.flags.includes("duplicate"), d.title);
    assert.equal(d.ticked, false);
  }
});

test("the AI's 'same as' is used only when that dish is really on the menu", () => {
  const out = toDrafts(
    answer([dish({ title: "Veg. Momo Steam", same_as: "Veg Momo" }), dish({ title: "Paneer Tikka", same_as: "Made Up Dish" })]),
    { categories: [], dishTitles: ["Veg Momo"] },
    () => "id"
  );
  const [same, other] = out.categories[0].dishes;
  assert.equal(same.sameAs, "Veg Momo");
  assert.ok(same.flags.includes("duplicate"));
  assert.equal(same.ticked, false);
  assert.equal(other.sameAs, undefined);
  assert.ok(!other.flags.includes("duplicate"));
  assert.equal(other.ticked, true);
});
