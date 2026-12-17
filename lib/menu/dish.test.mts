import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanDish } from "./dish.ts";

test("a dish keeps only its own fields, trimmed, with a real price", () => {
  const r = cleanDish({ title: "  Momo ", description: "Steamed dumplings", price: "12.5", image: "", isAvailable: false, businessId: "x" });
  assert.deepEqual(r, { ok: true, dish: { title: "Momo", description: "Steamed dumplings", price: "12.5", image: null } });
});

test("a price must be a number from 0 up", () => {
  assert.equal(cleanDish({ title: "Momo", description: "", price: "abc", image: "" }).ok, false);
  assert.equal(cleanDish({ title: "Momo", description: "", price: "-1", image: "" }).ok, false);
  assert.equal(cleanDish({ title: "Momo", description: "", price: "$9", image: "" }).ok, true);
});

test("a dish needs a name", () => {
  assert.equal(cleanDish({ title: " ", description: "", price: "5", image: "" }).ok, false);
});
