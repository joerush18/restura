import { test } from "node:test";
import assert from "node:assert/strict";
import { selectionFromChosen } from "./options.ts";

const groups = [
  { id: "g1", name: "Spice", min: 1, max: 1, choices: [{ id: "c1", name: "Mild", price: 0 }, { id: "c2", name: "Hot", price: 0 }] },
  { id: "g2", name: "Extras", min: 0, max: 2, choices: [{ id: "c3", name: "Rice", price: 3 }, { id: "c4", name: "Naan", price: 4, isAvailable: false }] },
];

test("a past item's choices map back to today's option ids", () => {
  assert.deepEqual(selectionFromChosen(groups, [{ group: "Spice", choice: "Hot", price: 0 }, { group: "Extras", choice: "Rice", price: 3 }]), { g1: ["c2"], g2: ["c3"] });
});
test("no stored choices on a dish without options is an empty selection", () => {
  assert.deepEqual(selectionFromChosen([], null), {});
});
test("a choice that's gone or sold out, or a required group left empty, can't be repeated as-is", () => {
  assert.equal(selectionFromChosen(groups, [{ group: "Spice", choice: "Extra hot", price: 0 }]), null);
  assert.equal(selectionFromChosen(groups, [{ group: "Spice", choice: "Mild", price: 0 }, { group: "Extras", choice: "Naan", price: 4 }]), null);
  assert.equal(selectionFromChosen(groups, []), null);
});
