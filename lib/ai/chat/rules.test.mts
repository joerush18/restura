import { test } from "node:test";
import assert from "node:assert/strict";
import { basketLines, bookingCard, chatLimit, chatUsageLine, dishCards, menuForPrompt } from "./rules.ts";

const size = { id: "size", name: "Size", min: 1, max: 1, choices: [{ id: "reg", name: "Regular", price: 0 }, { id: "large", name: "Large", price: 4 }] };
const dish = (id: string, o: Record<string, unknown> = {}) => ({ id, title: id.toUpperCase(), description: "", price: 10, image: null, section: "Mains", available: true, groups: [], ...o });
const menu = [dish("a"), dish("b"), dish("c"), dish("d"), dish("gone", { available: false }), dish("curry", { title: "Curry", price: 20, groups: [size] })];

const base = { tier: "PRO" as const, on: true, usedThisMonth: 0, chatLastHour: 0, ipLastHour: 0 };

test("the assistant only runs for Pro restaurants that switched it on, within limits", () => {
  assert.deepEqual(chatLimit({ ...base, tier: "FREE" }), { ok: false, reason: "off" });
  assert.deepEqual(chatLimit({ ...base, on: false }), { ok: false, reason: "off" });
  assert.deepEqual(chatLimit({ ...base, usedThisMonth: 2000 }), { ok: false, reason: "monthly" });
  assert.deepEqual(chatLimit({ ...base, chatLastHour: 30 }), { ok: false, reason: "busy" });
  assert.deepEqual(chatLimit({ ...base, ipLastHour: 60 }), { ok: false, reason: "busy" });
  assert.deepEqual(chatLimit({ ...base, tier: "PRO_GRACE", usedThisMonth: 1999, chatLastHour: 29, ipLastHour: 59 }), { ok: true });
});

test("dish cards: only this restaurant's available dishes, at most 3, no repeats", () => {
  const card = dishCards(["a", "zz", "a", "gone", "b", "c", "d"], menu);
  assert.equal(card?.kind, "dishes");
  assert.deepEqual(card?.kind === "dishes" && card.dishes.map((d) => d.id), ["a", "b", "c"]);
  assert.deepEqual(card?.kind === "dishes" && card.dishes[0], { id: "a", title: "A", price: 10, image: null, description: "", options: [] });
  assert.equal(dishCards("a", menu), null);
  assert.equal(dishCards(["zz"], menu), null);
});

test("a dish with a required choice and none given asks the guest to pick", () => {
  assert.deepEqual(basketLines([{ dish_id: "curry", quantity: 2, choices: [] }], menu), [{ kind: "pick", dish: { id: "curry", title: "Curry", price: 20, image: null, description: "", options: [size] } }]);
});

test("basket lines are priced from the menu, never from what the AI sends", () => {
  const [card] = basketLines([{ dish_id: "curry", quantity: 2, price: 0.01, choices: [{ group_id: "size", choice_ids: ["large"] }] }], menu);
  assert.equal(card.kind, "added");
  if (card.kind !== "added") return;
  assert.equal(card.lines[0].unitPrice, 24);
  assert.equal(card.lines[0].quantity, 2);
  assert.equal(card.lines[0].label, "Large");
  assert.deepEqual(card.lines[0].options, { size: ["large"] });
});

test("quantities are kept between 1 and 20; unknown and sold-out dishes are refused", () => {
  const [card] = basketLines([{ dish_id: "a", quantity: 0 }, { dish_id: "b", quantity: 99 }, { dish_id: "gone", quantity: 1 }, { dish_id: "nope", quantity: 1 }], menu);
  assert.equal(card.kind, "added");
  if (card.kind !== "added") return;
  assert.deepEqual(card.lines.map((l) => [l.menuId, l.quantity]), [["a", 1], ["b", 20]]);
  assert.deepEqual(basketLines("junk", menu), []);
});

test("booking card: a real date from today up to 90 days, 1 to 20 guests", () => {
  assert.deepEqual(bookingCard("2026-12-20", 4, "2026-12-18"), { kind: "book", date: "2026-12-20", guests: 4 });
  assert.equal(bookingCard("2026-12-17", 4, "2026-12-18"), null);
  assert.equal(bookingCard("2027-06-01", 4, "2026-12-18"), null);
  assert.equal(bookingCard("2026-02-30", 4, "2026-12-18"), null);
  assert.equal(bookingCard("2026-12-20", 0, "2026-12-18"), null);
});

test("the menu the AI sees lists ids, prices, sold-out dishes and options", () => {
  const text = menuForPrompt(menu);
  assert.match(text, /^curry \| Mains \| Curry \| 20 \|/m);
  assert.match(text, /Size\(1-1\): reg Regular \+0 \/ large Large \+4/);
  assert.match(text, /^gone .*SOLD OUT/m);
});

test("the plan page line for the assistant", () => {
  assert.equal(chatUsageLine(340, new Date("2026-12-18T10:00:00Z")), "Guest assistant: 340 of 2,000 messages used this month. Resets 1 January.");
});
