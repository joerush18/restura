// Run: node --test lib/menu/options.test.mts
import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanGroups, parseGroups, priceChoices, OptionError, optionSummary, cartKey } from "./options.ts";

const groups = [
  { id: "size", name: "Size", min: 1, max: 1, choices: [
    { id: "reg", name: "Regular", price: 0 },
    { id: "lg", name: "Large", price: 4 },
    { id: "xl", name: "Family", price: 9, isAvailable: false },
  ] },
  { id: "extra", name: "Extras", min: 0, max: 2, choices: [
    { id: "cheese", name: "Extra cheese", price: 1.5 },
    { id: "egg", name: "Egg", price: 2 },
    { id: "chilli", name: "Chilli oil", price: 0.5 },
  ] },
];

test("prices the chosen options and lists them in menu order", () => {
  const r = priceChoices(groups, { extra: ["egg", "cheese"], size: ["lg"] });
  assert.equal(r.extra, 7.5);
  assert.deepEqual(r.chosen.map((c) => c.choice), ["Large", "Extra cheese", "Egg"]);
});
test("a required group must be answered", () => {
  assert.throws(() => priceChoices(groups, {}), (e: unknown) => e instanceof OptionError && /choose your size/i.test((e as Error).message));
});
test("too many picks are refused", () => {
  assert.throws(() => priceChoices(groups, { size: ["reg"], extra: ["egg", "cheese", "chilli"] }), /up to 2/);
});
test("two picks in a pick-one group are refused", () => {
  assert.throws(() => priceChoices(groups, { size: ["reg", "lg"] }), OptionError);
});
test("sold-out and unknown choices are refused", () => {
  assert.throws(() => priceChoices(groups, { size: ["xl"] }), /Family is sold out/);
  assert.throws(() => priceChoices(groups, { size: ["nope"] }), OptionError);
  assert.throws(() => priceChoices(groups, { size: ["reg"], ghost: ["x"] }), OptionError);
});
test("a dish without options takes no selection", () => {
  assert.deepEqual(priceChoices([], {}), { extra: 0, chosen: [] });
  assert.deepEqual(priceChoices([], undefined), { extra: 0, chosen: [] });
});
test("duplicate picks count once", () => {
  assert.equal(priceChoices(groups, { size: ["lg", "lg"] }).extra, 4);
});

test("summary for tickets and receipts", () => {
  const { chosen } = priceChoices(groups, { size: ["lg"], extra: ["cheese"] });
  assert.equal(optionSummary(chosen, " no onions "), "Large · Extra cheese · “no onions”");
  assert.equal(optionSummary([], ""), "");
});

test("cart key: same dish, same choices → same line, whatever the order", () => {
  assert.equal(cartKey("m1", { extra: ["egg", "cheese"], size: ["lg"] }, ""), cartKey("m1", { size: ["lg"], extra: ["cheese", "egg"] }, ""));
  assert.notEqual(cartKey("m1", { size: ["lg"] }, ""), cartKey("m1", { size: ["reg"] }, ""));
  assert.notEqual(cartKey("m1", {}, "no onions"), cartKey("m1", {}, ""));
  assert.equal(cartKey("m1", {}, ""), "m1");
});

test("cleanGroups: tidies a valid editor payload", () => {
  const r = cleanGroups([{ id: "g", name: " Size ", min: 1, max: 1, choices: [{ id: "a", name: " Small ", price: "0" }, { id: "b", name: "Big", price: "2.505" }] }]);
  assert.ok("groups" in r);
  if ("groups" in r) {
    assert.equal(r.groups[0].name, "Size");
    assert.equal(r.groups[0].choices[1].price, 2.51);
    assert.equal(r.groups[0].choices[0].isAvailable, true);
  }
});
test("cleanGroups: explains what's wrong", () => {
  assert.match((cleanGroups([{ id: "g", name: "", min: 0, max: 1, choices: [{ id: "a", name: "x", price: 0 }] }]) as { error: string }).error, /name/i);
  assert.match((cleanGroups([{ id: "g", name: "Size", min: 0, max: 1, choices: [] }]) as { error: string }).error, /choice/i);
  assert.match((cleanGroups([{ id: "g", name: "Size", min: 0, max: 1, choices: [{ id: "a", name: "x", price: -1 }] }]) as { error: string }).error, /price/i);
  assert.match((cleanGroups([{ id: "g", name: "Size", min: 2, max: 3, choices: [{ id: "a", name: "x", price: 0 }] }]) as { error: string }).error, /choices/i);
});
test("parseGroups: tolerates junk from the database", () => {
  assert.deepEqual(parseGroups(null), []);
  assert.deepEqual(parseGroups("nonsense"), []);
  assert.equal(parseGroups(groups).length, 2);
});
test("summary ignores malformed stored options", () => {
  assert.equal(optionSummary("junk" as unknown, null), "");
  assert.equal(optionSummary([{ choice: "Hot" }, null, 5] as unknown, null), "Hot");
});
