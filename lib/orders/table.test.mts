// Run: node --test lib/orders/table.test.mts
import { test } from "node:test";
import assert from "node:assert/strict";
import { resolveTable, OrderInputError } from "./price.ts";

const tables = [{ id: "t1" }, { id: "t2" }]; // the restaurant's active tables

test("dine-in with a valid table keeps it", () => {
  assert.equal(resolveTable("DINE_IN", "t2", tables), "t2");
});
test("dine-in without a table is refused when the restaurant has tables", () => {
  assert.throws(() => resolveTable("DINE_IN", undefined, tables), (e: unknown) => e instanceof OrderInputError && /table/i.test(e.message));
});
test("dine-in is allowed without a table when the restaurant has none", () => {
  assert.equal(resolveTable("DINE_IN", undefined, []), null);
});
test("a table from another restaurant or inactive is refused", () => {
  assert.throws(() => resolveTable("DINE_IN", "other", tables), OrderInputError);
});
test("takeaway and delivery never carry a table", () => {
  assert.equal(resolveTable("TAKEAWAY", "t1", tables), null);
  assert.equal(resolveTable("DELIVERY", "t1", tables), null);
});
