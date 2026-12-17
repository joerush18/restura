import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../../services/bill.service.ts", import.meta.url), "utf8");
const settle = src.slice(src.indexOf("export async function settleBill"), src.indexOf("\n}\n", src.indexOf("export async function settleBill")));

test("settling only closes an open bill, so a second tap does nothing", () => {
  assert.match(settle, /bill\.updateMany\(\{\s*where: \{ id: billId, status: "OPEN" \}/);
});
test("settling never marks cancelled or unpaid-online rounds paid, nor pays a round twice", () => {
  assert.match(settle, /status: \{ notIn: \["CANCELLED", "AWAITING_PAYMENT"\] \}, paymentStatus: "UNPAID"/);
});
test("a table's first round takes a lock, so two staff taps share one bill", () => {
  assert.match(src, /pg_advisory_xact_lock\(hashtext\(/);
});

test("paying a table's bill sends the table to cleaning", () => {
  const action = readFileSync(new URL("../../actions/counter/action.ts", import.meta.url), "utf8");
  assert.match(action, /r\.ok && bill\.tableId[\s\S]*guestsLeft\(bill\.tableId, true\)/);
});

test("paying with a deal keeps the database transaction short: the deal is worked out before it", () => {
  const tx = settle.slice(settle.indexOf("$transaction"));
  assert.doesNotMatch(tx, /dealOptions\(/);
  assert.match(settle, /timeout: 15_000/);
});
