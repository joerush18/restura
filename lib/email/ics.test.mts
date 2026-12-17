// Run: node --test lib/email/ics.test.mts
import { test } from "node:test";
import assert from "node:assert/strict";
import { bookingIcs } from "./ics.ts";

test("calendar file for a booking", () => {
  const ics = bookingIcs(
    { bookingNumber: "BK1", date: "2026-12-24", startTime: "19:00", endTime: "21:00", guests: 4 },
    { name: "Joey's Kitchen", address: "7 Campbell Pde, Manly; NSW" }
  );
  assert.ok(ics.startsWith("BEGIN:VCALENDAR\r\n"));
  assert.ok(ics.includes("UID:BK1@restura\r\n"));
  assert.ok(ics.includes("DTSTART:20261224T190000\r\n"));
  assert.ok(ics.includes("DTEND:20261224T210000\r\n"));
  assert.ok(ics.includes("LOCATION:7 Campbell Pde\\, Manly\\; NSW\r\n"));
  assert.ok(ics.includes("SUMMARY:Table for 4 at Joey's Kitchen\r\n"));
  assert.ok(ics.trimEnd().endsWith("END:VCALENDAR"));
});

test("closing after midnight ends the next day", () => {
  const ics = bookingIcs({ bookingNumber: "BK2", date: "2026-12-31", startTime: "23:00", endTime: "01:00", guests: 2 }, { name: "X", address: null });
  assert.ok(ics.includes("DTEND:20270101T010000\r\n"));
  assert.ok(!ics.includes("LOCATION"));
});
