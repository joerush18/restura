// Run: node --test lib/orders/price.test.mts
import { test } from "node:test";
import assert from "node:assert/strict";
import { priceItems, OrderInputError } from "./price.ts";

const menus = [
  { id: "m1", title: "Momo", price: "17.5", isAvailable: true },
  { id: "m2", title: "Kheer", price: "7.9", isAvailable: false },
];

test("uses the database price, not the client's", () => {
  const r = priceItems([{ menuId: "m1", quantity: 2, price: 0.01 }], menus);
  assert.equal(r.subtotal, 35);
  assert.deepEqual(r.lines, [{ menuId: "m1", quantity: 2, price: 17.5, total: 35 }]);
});
test("rejects a sold-out dish by name", () => {
  assert.throws(() => priceItems([{ menuId: "m2", quantity: 1 }], menus), (e: unknown) => e instanceof OrderInputError && /Kheer.*sold out/.test(e.message));
});
test("rejects a dish from another restaurant / unknown id", () => {
  assert.throws(() => priceItems([{ menuId: "zzz", quantity: 1 }], menus), OrderInputError);
});
test("rejects bad quantities", () => {
  for (const quantity of [0, -1, 1.5, 100, NaN]) {
    assert.throws(() => priceItems([{ menuId: "m1", quantity }], menus), OrderInputError, String(quantity));
  }
});
test("rounds money to cents", () => {
  const r = priceItems([{ menuId: "m1", quantity: 3 }], [{ id: "m1", title: "X", price: "0.1", isAvailable: true }]);
  assert.equal(r.subtotal, 0.3);
});

test("option extras (worked out by the server) are added to each unit", () => {
  const menus = [{ id: "m1", title: "Momo", price: "10", isAvailable: true }];
  const r = priceItems([{ menuId: "m1", quantity: 2, extra: 4.5 }], menus);
  assert.equal(r.lines[0].price, 14.5);
  assert.equal(r.subtotal, 29);
});
