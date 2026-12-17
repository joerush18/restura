import { test } from "node:test";
import assert from "node:assert/strict";
import { checkPicks, cleanCombo, parseSlots, slotAllows, splitPrice } from "./combo.ts";

const main = { id: "s1", name: "Main", qty: 1, menuIds: [], categoryIds: ["mains"] };
const drink = { id: "s2", name: "Drink", qty: 2, menuIds: ["lassi"], categoryIds: [] };
const dishes = [
  { id: "curry", categoryIds: ["mains"] },
  { id: "dal", categoryIds: ["mains"] },
  { id: "lassi", categoryIds: ["drinks"] },
  { id: "cola", categoryIds: ["drinks"] },
];

test("a slot takes dishes from its categories or its dish list; an empty slot takes any dish", () => {
  assert.equal(slotAllows(main, dishes[0]), true);
  assert.equal(slotAllows(main, dishes[2]), false);
  assert.equal(slotAllows(drink, dishes[2]), true);
  assert.equal(slotAllows(drink, dishes[3]), false);
  assert.equal(slotAllows({ ...main, categoryIds: [] }, dishes[3]), true);
});

test("picks must fill every slot exactly, with dishes that slot allows", () => {
  const slots = [main, drink];
  assert.equal(checkPicks(slots, [{ slotId: "s1", menuId: "curry" }, { slotId: "s2", menuId: "lassi" }, { slotId: "s2", menuId: "lassi" }], dishes), null);
  assert.equal(checkPicks(slots, [{ slotId: "s1", menuId: "curry" }, { slotId: "s2", menuId: "lassi" }], dishes), "Choose 2 for Drink.");
  assert.equal(checkPicks(slots, [{ slotId: "s1", menuId: "lassi" }, { slotId: "s2", menuId: "lassi" }, { slotId: "s2", menuId: "lassi" }], dishes), "That dish can't go in Main.");
  assert.equal(checkPicks(slots, [{ slotId: "zz", menuId: "curry" }], dishes), "That combo has changed. Please choose again.");
  assert.equal(checkPicks(slots, [{ slotId: "s1", menuId: "gone" }, { slotId: "s2", menuId: "lassi" }, { slotId: "s2", menuId: "lassi" }], dishes), "That dish can't go in Main.");
});

test("the combo price is split across its dishes by their menu price, to the cent", () => {
  assert.deepEqual(splitPrice(15, [10, 5]), [10, 5]);
  assert.deepEqual(splitPrice(12, [10, 5]), [8, 4]);
  const parts = splitPrice(10, [3, 3, 3]);
  assert.equal(Math.round(parts.reduce((s, p) => s + p, 0) * 100), 1000);
  assert.deepEqual(splitPrice(9, [0, 0]), [4.5, 4.5]);
});

test("a combo needs a name, a price and at least one slot", () => {
  const ok = cleanCombo({ name: " Lunch set ", price: 15, slots: [{ name: "Main", qty: 1, menuIds: [], categoryIds: ["mains"] }] });
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.value.name, "Lunch set");
    assert.equal(ok.value.slots[0].id.length > 0, true);
  }
  assert.deepEqual(cleanCombo({ name: "", price: 15, slots: [main] }), { ok: false, error: "Give the combo a name." });
  assert.deepEqual(cleanCombo({ name: "X", price: 0, slots: [main] }), { ok: false, error: "Set a price above $0." });
  assert.deepEqual(cleanCombo({ name: "X", price: 15, slots: [] }), { ok: false, error: "Add at least one slot, such as “1 main”." });
  assert.deepEqual(cleanCombo({ name: "X", price: 15, slots: [{ ...main, name: " " }] }), { ok: false, error: "Name every slot, such as “Main”." });
});

test("stored slots are read defensively", () => {
  assert.deepEqual(parseSlots(null), []);
  assert.deepEqual(parseSlots([{ id: "s1", name: "Main", qty: 1, menuIds: ["a"], categoryIds: [] }, { bad: true }]), [{ id: "s1", name: "Main", qty: 1, menuIds: ["a"], categoryIds: [] }]);
});
