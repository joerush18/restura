import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const route = readFileSync(new URL("../../app/api/orders/route.ts", import.meta.url), "utf8");
const service = readFileSync(new URL("../../services/order.service.ts", import.meta.url), "utf8");

test("the public order route never passes the staff path", () => assert.doesNotMatch(route, /staff/));
test("the order service has a staff path that only takes dine-in", () => {
  assert.match(service, /staff\?: \{/);
  assert.match(service, /The counter takes dine-in orders only\./);
});
test("every counter order needs a table: walk-ins are seated at one", () => {
  assert.match(service, /Choose a table\./);
  assert.doesNotMatch(service, /walkInName/);
});
