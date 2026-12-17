// Run: node --test lib/hours/week.test.mts
import { test } from "node:test";
import assert from "node:assert/strict";
import { DAYS, dayError, planSave, summary, toWeek } from "./week.ts";

const row = (day: string, start = "09:00", end = "17:00", isActive = true, id = day.slice(0, 3)) => ({ id, day, start, end, isActive });

test("seven days, Monday first; missing or switched-off days are closed", () => {
  const w = toWeek([row("Tuesday"), row("Monday", "07:00", "22:00"), row("Friday", "09:00", "17:00", false)]);
  assert.deepEqual(w.map((d) => d.day), DAYS);
  assert.deepEqual(w[0], { day: "Monday", open: true, start: "07:00", end: "22:00", id: "Mon" });
  assert.equal(w[2].open, false); // Wednesday: no row
  assert.equal(w[4].open, false); // Friday: switched off
  assert.equal(w[4].start, "09:00"); // keeps its old hours for when it's switched back on
  assert.equal(w[2].start, "09:00"); // sensible default for a brand-new day
});

test("day names match whatever case was stored", () => {
  assert.equal(toWeek([row("monday")])[0].open, true);
});

test("hours must differ; closing after midnight is allowed", () => {
  assert.equal(dayError({ open: true, start: "09:00", end: "09:00" }), "Opening and closing can't be the same time.");
  assert.equal(dayError({ open: true, start: "", end: "17:00" }), "Choose both times.");
  assert.equal(dayError({ open: true, start: "17:00", end: "01:00" }), null);
  assert.equal(dayError({ open: false, start: "", end: "" }), null);
});

test("save plan: create new open days, update changed ones, switch off closed ones, skip the rest", () => {
  const rows = [row("Monday"), row("Tuesday"), row("Wednesday"), row("Thursday", "09:00", "17:00", false)];
  const week = toWeek(rows);
  week[0].end = "22:00"; // Monday changed
  week[2].open = false; // Wednesday closed
  week[3].open = true; // Thursday reopened
  week[5].open = true; // Saturday new
  const plan = planSave(rows, week);
  assert.deepEqual(plan.creates, [{ day: "Saturday", start: "09:00", end: "17:00" }]);
  assert.deepEqual(plan.updates, [
    { id: "Mon", start: "09:00", end: "22:00", isActive: true },
    { id: "Wed", start: "09:00", end: "17:00", isActive: false },
    { id: "Thu", start: "09:00", end: "17:00", isActive: true },
  ]);
});

test("nothing changed means nothing to save", () => {
  const rows = [row("Monday")];
  assert.deepEqual(planSave(rows, toWeek(rows)), { creates: [], updates: [] });
});

test("summary in plain words", () => {
  const w = toWeek(DAYS.slice(0, 6).map((d) => row(d)));
  assert.equal(summary(w), "Open 6 days · closed Sunday");
  assert.equal(summary(toWeek(DAYS.map((d) => row(d)))), "Open every day");
  assert.equal(summary(toWeek([])), "Closed every day");
  assert.equal(summary(toWeek([row("Friday"), row("Saturday")])), "Open 2 days · closed 5");
});
