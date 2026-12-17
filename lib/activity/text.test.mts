import { test } from "node:test";
import assert from "node:assert/strict";
import { itemsLine, newOrderText, present, statusText, whereText } from "./text.ts";

test("where an order is for: its table, or pickup / delivery", () => {
  assert.equal(whereText({ orderType: "DINE_IN", tableName: "T3" }), "T3");
  assert.equal(whereText({ orderType: "DINE_IN", tableName: null }), "Dine-in");
  assert.equal(whereText({ orderType: "TAKEAWAY", tableName: null }), "Pickup");
  assert.equal(whereText({ orderType: "DELIVERY", tableName: null }), "Delivery");
});

test("headlines are short: the table, number and amount are shown beside them", () => {
  assert.equal(newOrderText("qr"), "New order via QR code");
  assert.equal(newOrderText("waiter"), "New order via Waiter");
  assert.equal(newOrderText("web"), "New order via website");
  assert.equal(statusText("CONFIRMED"), "Order accepted");
  assert.equal(statusText("PREPARING"), "Cooking started");
  assert.equal(statusText("READY"), "Ready to serve");
  assert.equal(statusText("DELIVERED"), "Served");
  assert.equal(statusText("CANCELLED", true), "Cancelled automatically");
  assert.equal(statusText("WHATEVER"), null);
});

test("items read as one line, long orders cut short", () => {
  assert.equal(itemsLine([{ quantity: 2, title: "Butter Chicken" }, { quantity: 1, title: "Mango Lassi" }]), "2× Butter Chicken, 1× Mango Lassi");
  const many = Array.from({ length: 12 }, (_, i) => ({ quantity: 1, title: `Slow-cooked special dish number ${i}` }));
  assert.match(itemsLine(many), /, \+\d+ more$/);
  assert.ok(itemsLine(many).length <= 200);
});

test("a new order shows its table, number, first items as chips, and its total", () => {
  const p = present({ kind: "order", text: "New order via QR code", detail: "2× Butter Chicken, 1× Garlic Naan, 2× Mango Lassi, 1× Kulfi", tableName: "T3" }, { code: "A1B2C3", orderType: "DINE_IN", total: 62.4 });
  assert.deepEqual(p, { title: "New order", note: "via QR code", place: "T3", ref: "#A1B2C3", amount: 62.4, items: ["2× Butter Chicken", "1× Garlic Naan", "2× Mango Lassi"], moreItems: 1, problem: false, who: null });
});

test("a pickup order's place comes from the order; a status change shows no amount", () => {
  const p = present({ kind: "order", text: "Cancelled automatically", detail: null, tableName: null }, { code: "D4E5F6", orderType: "TAKEAWAY", total: 18 });
  assert.equal(p.place, "Pickup");
  assert.equal(p.amount, null);
  assert.equal(p.problem, true);
});

test("a paid bill takes its amount from the end of the line, and keeps the deal as a note", () => {
  const p = present({ kind: "payment", text: "Bill paid · card · $62.40", detail: "10% off dine-in −$6.93", tableName: "T3" }, null);
  assert.equal(p.title, "Bill paid · card");
  assert.equal(p.amount, 62.4);
  assert.equal(p.note, "10% off dine-in −$6.93");
  assert.deepEqual(p.items, []);
});

test("table lines keep their detail as a note", () => {
  const p = present({ kind: "table", text: "Walk-in seated", detail: "4 guests · Sam", tableName: "T3" }, null);
  assert.deepEqual([p.title, p.note, p.place, p.ref, p.amount], ["Walk-in seated", "4 guests · Sam", "T3", null, null]);
  assert.equal(present({ kind: "table", text: "Left without paying", detail: "$39.00 still open", tableName: "T3" }, null).problem, true);
});

test("a line says who did it, when a person did", () => {
  assert.equal(present({ kind: "payment", text: "Bill paid · cash · $20.00", detail: null, tableName: "T5", actorName: "Asha" }, null).who, "Asha");
  assert.equal(present({ kind: "order", text: "Cancelled automatically", detail: null, tableName: null }, null).who, null);
});
