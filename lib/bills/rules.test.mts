import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { billTotal, billRounds, billLabel, receiptLines, unserved } from "./rules.ts";

test("bill total leaves out cancelled rounds", () => {
  assert.equal(billTotal([{ total: 12.5, status: "CONFIRMED" }, { total: 7.25, status: "CANCELLED" }, { total: 3.1, status: "READY" }]), 15.6);
  assert.equal(billTotal([]), 0);
});
test("bill rounds drop cancelled and unpaid-online orders", () => {
  const r = billRounds([{ status: "CONFIRMED" }, { status: "CANCELLED" }, { status: "READY" }, { status: "AWAITING_PAYMENT" }]);
  assert.deepEqual(r.map((x) => x.status), ["CONFIRMED", "READY"]);
});
test("bill labels", () => {
  assert.equal(billLabel({ tableName: "T4", name: null }), "T4");
  assert.equal(billLabel({ tableName: null, name: "Sam" }), "Walk-in · Sam");
  assert.equal(billLabel({ tableName: null, name: null }), "Walk-in");
});

test("the bill waits until every order on it is served; cancelled ones don't count", () => {
  const r = (status: string) => ({ status, total: 10 });
  assert.equal(unserved([r("DELIVERED"), r("CANCELLED")]).length, 0);
  assert.deepEqual(unserved([r("DELIVERED"), r("PREPARING"), r("READY"), r("AWAITING_PAYMENT")]).map((x) => x.status), ["PREPARING", "READY"]);
});

test("paying is refused while anything is unserved", () => {
  const src = readFileSync(new URL("../../actions/counter/action.ts", import.meta.url), "utf8");
  const fn = src.slice(src.indexOf("export async function settle("));
  assert.ok(fn.indexOf("isn't served yet") > -1 && fn.indexOf("isn't served yet") < fn.indexOf("settleBill("), "settle checks for unserved orders before taking payment");
});

test("receipt lines add up the same dish across orders, keeping different choices apart", () => {
  const item = (title: string, quantity: number, total: number, detail = "", combo: string | null = null) => ({ title, quantity, total, detail, combo });
  const lines = receiptLines([
    { status: "DELIVERED", items: [item("Chicken Thukpa", 1, 18.8), item("Sweet Lassi", 1, 7)] },
    { status: "DELIVERED", items: [item("Chicken Thukpa", 2, 37.6), item("Chicken Thukpa", 1, 20.8, "Extra spicy")] },
    { status: "CANCELLED", items: [item("Sweet Lassi", 5, 35)] },
  ]);
  assert.deepEqual(lines, [
    { title: "Chicken Thukpa", detail: null, quantity: 3, total: 56.4 },
    { title: "Sweet Lassi", detail: null, quantity: 1, total: 7 },
    { title: "Chicken Thukpa", detail: "Extra spicy", quantity: 1, total: 20.8 },
  ]);
});
