// Run: node --test lib/club/session.test.mts
import { test } from "node:test";
import assert from "node:assert/strict";
import { hashCode, makeLoginCode, readSession, signSession } from "./session.ts";

const S = "test-secret-123";
const now = Date.UTC(2026, 11, 16);

test("a signed session reads back for its restaurant only", () => {
  const v = signSession("mem-1", "biz-1", now + 1000, S);
  assert.equal(readSession(v, "biz-1", now, S), "mem-1");
  assert.equal(readSession(v, "biz-2", now, S), null);
  assert.equal(readSession(v, "biz-1", now, "other-secret"), null);
  assert.equal(readSession(v, "biz-1", now + 2000, S), null);
});

test("a tampered session is refused", () => {
  const v = signSession("mem-1", "biz-1", now + 1000, S);
  assert.equal(readSession(v.replace("mem-1", "mem-2"), "biz-1", now, S), null);
  assert.equal(readSession("garbage", "biz-1", now, S), null);
  assert.equal(readSession(undefined, "biz-1", now, S), null);
});

test("login codes are 6 digits and hashed per email and restaurant", () => {
  const c = makeLoginCode(new Uint8Array([255, 255, 255, 255]));
  assert.match(c, /^\d{6}$/);
  assert.match(makeLoginCode(new Uint8Array([0, 0, 0, 0])), /^\d{6}$/);
  const h = hashCode("123456", "a@x.co", "biz-1", S);
  assert.equal(h, hashCode("123456", "A@X.co ", "biz-1", S));
  assert.notEqual(h, hashCode("123456", "a@x.co", "biz-2", S));
  assert.notEqual(h, hashCode("123457", "a@x.co", "biz-1", S));
  assert.ok(!h.includes("123456"));
});
