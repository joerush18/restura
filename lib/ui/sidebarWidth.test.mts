// Run: node --test lib/ui/sidebarWidth.test.mts
import { test } from "node:test";
import assert from "node:assert/strict";
import { SIDEBAR_PX, resizeTo, savedWidth } from "./sidebarWidth.ts";

test("follows the pointer inside the limits", () => {
  assert.deepEqual(resizeTo(300), { collapse: false, width: 300 });
});
test("clamps to the min and max", () => {
  assert.deepEqual(resizeTo(170), { collapse: false, width: SIDEBAR_PX.min });
  assert.deepEqual(resizeTo(900), { collapse: false, width: SIDEBAR_PX.max });
});
test("dragging in past the snap point folds to icons", () => {
  assert.equal(resizeTo(SIDEBAR_PX.collapseBelow - 1).collapse, true);
  assert.equal(resizeTo(SIDEBAR_PX.collapseBelow).collapse, false);
});
test("saved width: junk or out-of-range falls back or clamps", () => {
  assert.equal(savedWidth(null), SIDEBAR_PX.default);
  assert.equal(savedWidth("abc"), SIDEBAR_PX.default);
  assert.equal(savedWidth("320"), 320);
  assert.equal(savedWidth("5000"), SIDEBAR_PX.max);
  assert.equal(savedWidth("10"), SIDEBAR_PX.min);
});
