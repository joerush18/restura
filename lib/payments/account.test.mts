import test from "node:test";
import assert from "node:assert/strict";
import { accountState } from "./account.ts";

test("no account", () => assert.equal(accountState(null), "none"));
test("setup unfinished until card payments are active", () => {
  assert.equal(accountState({ cardPayments: undefined }), "unfinished");
  assert.equal(accountState({ cardPayments: "restricted" }), "unfinished");
  assert.equal(accountState({ cardPayments: "pending" }), "unfinished");
  assert.equal(accountState({ cardPayments: "unsupported" }), "unfinished");
});
test("ready once card payments are active", () => assert.equal(accountState({ cardPayments: "active" }), "ready"));
