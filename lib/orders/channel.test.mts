import { test } from "node:test";
import assert from "node:assert/strict";
import { byChannel, isOnline, needsAction } from "./channel.ts";

test("online = placed on the website for pickup or delivery; table orders are dine-in", () => {
  assert.equal(isOnline({ orderType: "TAKEAWAY" }), true);
  assert.equal(isOnline({ orderType: "DELIVERY" }), true);
  assert.equal(isOnline({ orderType: "DINE_IN" }), false);
});

test("the tabs split the list; All keeps everything", () => {
  const orders = [{ orderType: "TAKEAWAY" }, { orderType: "DINE_IN" }, { orderType: "DELIVERY" }];
  assert.equal(byChannel(orders, "online").length, 2);
  assert.equal(byChannel(orders, "dine-in").length, 1);
  assert.equal(byChannel(orders, "all").length, 3);
});

test("needs action: not finished and not cancelled", () => {
  assert.equal(needsAction({ status: "PENDING" }), true);
  assert.equal(needsAction({ status: "READY" }), true);
  assert.equal(needsAction({ status: "DELIVERED" }), false);
  assert.equal(needsAction({ status: "CANCELLED" }), false);
});
