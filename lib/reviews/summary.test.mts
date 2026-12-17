// Run: node --test lib/reviews/summary.test.mts
import { test } from "node:test";
import assert from "node:assert/strict";
import { mood, pickReviews, verdict } from "./summary.ts";

const r = (id: string, rating: number, day: number, name = "Ann", comment = "Lovely momo") =>
  ({ id, rating, customerName: name, comment, createdAt: new Date(2026, 11, day).toISOString() });
const list = [r("a", 5, 1), r("b", 2, 3, "Bob", "Cold food"), r("c", 3, 2), r("d", 4, 4, "Cy", "Great service")];

test("mood buckets", () => {
  assert.equal(mood(5), "loved");
  assert.equal(mood(4), "loved");
  assert.equal(mood(3), "okay");
  assert.equal(mood(2), "unhappy");
  assert.equal(mood(1), "unhappy");
});
test("filter by mood, newest first by default", () => {
  assert.deepEqual(pickReviews(list, { mood: "loved" }).map((x) => x.id), ["d", "a"]);
  assert.deepEqual(pickReviews(list, {}).map((x) => x.id), ["d", "b", "c", "a"]);
});
test("filter by exact stars", () => {
  assert.deepEqual(pickReviews(list, { stars: 2 }).map((x) => x.id), ["b"]);
});
test("search matches name or words, any case", () => {
  assert.deepEqual(pickReviews(list, { query: "bob" }).map((x) => x.id), ["b"]);
  assert.deepEqual(pickReviews(list, { query: "SERVICE" }).map((x) => x.id), ["d"]);
});
test("lowest first puts unhappy guests on top, newest breaking ties", () => {
  assert.deepEqual(pickReviews(list, { sort: "lowest" }).map((x) => x.id), ["b", "c", "d", "a"]);
  assert.deepEqual(pickReviews(list, { sort: "highest" }).map((x) => x.id), ["a", "d", "c", "b"]);
});
test("does not change the list it was given", () => {
  const copy = list.map((x) => x.id);
  pickReviews(list, { sort: "lowest" });
  assert.deepEqual(list.map((x) => x.id), copy);
});
test("verdict wording", () => {
  assert.equal(verdict(0, 0), "No reviews yet");
  assert.equal(verdict(4.7, 12), "Guests love it here");
  assert.equal(verdict(4.1, 12), "Guests are happy");
  assert.equal(verdict(3.4, 12), "Mixed feelings");
  assert.equal(verdict(2.2, 12), "Guests are unhappy");
});
