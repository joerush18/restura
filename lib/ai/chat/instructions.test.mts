import { test } from "node:test";
import assert from "node:assert/strict";
import { chatInstructions, offTopicReply } from "./instructions.ts";

const args = {
  name: "Joey's kitchen",
  menu: "a | Momo | Veg Momo | 16.5 |  |  | \nb | Curries | Lamb Curry | 24 | Slow cooked |  | ",
  hours: [{ day: "Monday", open: true, start: "11:00", end: "21:00" }, { day: "Tuesday", open: false, start: "", end: "" }],
  address: "1 King St",
  phone: "02 1234 5678",
  today: "2026-12-18 (Friday)",
};

test("the assistant only knows this restaurant: name, every dish, hours, address and phone", () => {
  const text = chatInstructions(args);
  for (const s of ["Joey's kitchen", "Veg Momo", "Lamb Curry", "Monday 11:00–21:00", "Tuesday closed", "1 King St", "02 1234 5678", "2026-12-18 (Friday)"]) assert.ok(text.includes(s), s);
});

test("off-topic and nonsense get the exact redirect, which the instructions quote", () => {
  assert.equal(offTopicReply("Joey's kitchen"), "I can only help with Joey's kitchen: the menu, dish suggestions, adding dishes to your order, opening hours and booking a table. What would you like?");
  assert.ok(chatInstructions(args).includes(offTopicReply("Joey's kitchen")));
});
