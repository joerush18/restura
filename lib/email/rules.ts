// Which guest email goes out for which event. Pure (no imports) so it runs under node --test.

export const EMAIL_KINDS = [
  { id: "order-received", label: "Order received", hint: "Receipt and a tracking link, as soon as an online order comes in." },
  { id: "order-ready", label: "Order ready", hint: "Tells pickup guests their food is ready." },
  { id: "order-cancelled", label: "Order cancelled", hint: "When an online order is cancelled, by you or automatically." },
  { id: "booking-received", label: "Booking request received", hint: "Lets guests know you've got their request." },
  { id: "booking-confirmed", label: "Booking confirmed", hint: "With a calendar file so it lands in their calendar." },
  { id: "booking-cancelled", label: "Booking cancelled", hint: "When you decline or cancel a booking." },
  { id: "booking-reminder", label: "Booking reminder", hint: "The day before, for bookings made a day or more ahead." },
  { id: "review-request", label: "How was it?", hint: "After a visit or pickup. At most once a month per guest." },
  { id: "reward-ready", label: "Reward ready", hint: "Club members' loyalty, welcome and birthday rewards, with their code." },
  { id: "owner-booking-request", label: "New booking request (to you)", hint: "Emails you when a request needs your OK." },
] as const;

/** club-code (the club sign-in code) is always sent, so it has no switch and isn't listed above. */
export type EmailKind = (typeof EMAIL_KINDS)[number]["id"] | "club-code";

export const REVIEW_COOLDOWN_DAYS = 30;

type OrderLike = { orderType: string; tableId: string | null };

/** The guest email for an order event, or null. Orders placed at a table never email: the guest is there. */
export function orderEmailFor(event: string, o: OrderLike): EmailKind | null {
  if (o.tableId) return null;
  if (event === "created") return "order-received";
  if (event === "READY") return o.orderType === "TAKEAWAY" ? "order-ready" : null;
  if (event === "CANCELLED") return "order-cancelled";
  if (event === "DELIVERED") return "review-request";
  return null;
}

export function bookingEmailFor(event: string): EmailKind[] {
  switch (event) {
    case "created":
      return ["booking-received", "owner-booking-request"];
    case "CONFIRMED":
      return ["booking-confirmed"];
    case "CANCELLED":
      return ["booking-cancelled"];
    case "COMPLETED":
      return ["review-request"];
    default:
      return [];
  }
}

/** One key per email; the log's unique index on it stops a second send. Reminders are per booking date. */
export function dedupeKey(kind: EmailKind, id: string, date?: Date): string {
  return date ? `${kind}:${id}:${date.toISOString().slice(0, 10)}` : `${kind}:${id}`;
}

export function cleanEmail(raw: string | null | undefined): string | null {
  const e = (raw ?? "").trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? e : null;
}

/** Reminders go to confirmed bookings for tomorrow that were made at least a day before. */
export function needsReminder(b: { status: string; createdAt: Date; bookingDate: Date }, tomorrow: Date): boolean {
  return (
    b.status === "CONFIRMED" &&
    b.bookingDate.getTime() === tomorrow.getTime() &&
    tomorrow.getTime() - b.createdAt.getTime() >= 24 * 60 * 60 * 1000
  );
}

/** Tomorrow's date in the restaurant's zone, as UTC midnight (how booking dates are stored). Bad or no zone → UTC. */
export function tomorrowIn(timeZone: string | null, now: Date): Date {
  let y = now.getUTCFullYear();
  let m = now.getUTCMonth() + 1;
  let d = now.getUTCDate();
  if (timeZone) {
    try {
      const parts = new Intl.DateTimeFormat("en-US", { timeZone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(now);
      const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
      [y, m, d] = [get("year"), get("month"), get("day")];
    } catch {
      // invalid zone: keep UTC
    }
  }
  return new Date(Date.UTC(y, m - 1, d + 1));
}
