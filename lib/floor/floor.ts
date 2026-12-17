// Floor plan rules. Pure (no imports) so they run under node --test.

export type TableState = "free" | "reserved" | "seated" | "clearing";

/** A booking counts as "reserved" on the floor this long before it starts. */
export const RESERVED_WITHIN_MIN = 60;
/** Unseated bookings become no-shows this long after their start. */
export const NO_SHOW_AFTER_MIN = 20;
/** After the last order is done, a table shows "needs clearing" for this long unless marked ready. */
const CLEARING_WINDOW_MIN = 120;

export const tableShape = (capacity: number) => (capacity <= 2 ? "round" : capacity <= 4 ? "square" : "long");

export function toMin(hhmm: string) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  return m ? Number(m[1]) * 60 + Number(m[2]) : NaN;
}

/** Smallest table that seats the party and has no overlapping booking. Tables in display order. */
export function pickTable(
  tables: { id: string; capacity: number }[],
  taken: { tableId: string; startMin: number; endMin: number }[],
  want: { guests: number; startMin: number; endMin: number }
): string | null {
  const free = tables
    .filter((t) => t.capacity >= want.guests)
    .filter((t) => !taken.some((b) => b.tableId === t.id && b.startMin < want.endMin && want.startMin < b.endMin));
  free.sort((a, b) => a.capacity - b.capacity); // stable: keeps display order among equals
  return free[0]?.id ?? null;
}

/**
 * Booking dates are stored as UTC midnight of the chosen day and times as local "HH:MM".
 * tzOffsetMin is the dashboard's Date#getTimezoneOffset() (UTC − local, in minutes).
 */
export function bookingStart(bookingDate: Date, hhmm: string, tzOffsetMin: number) {
  const d = new Date(bookingDate);
  const local = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) + toMin(hhmm) * 60_000;
  return new Date(local + tzOffsetMin * 60_000);
}

export function tableState(
  t: {
    manual: { status: string; since: Date } | null;
    activeOrder: { createdAt: Date } | null;
    lastDoneAt: Date | null;
    nextBooking: { start: Date } | null;
  },
  now: Date
): { state: TableState; since?: Date } {
  const { manual, activeOrder, lastDoneAt, nextBooking } = t;
  if (manual?.status === "OCCUPIED") return { state: "seated", since: manual.since };
  // An unfinished order seats the table, unless staff marked it cleared or ready after that order came
  // in (guests paid and left before it was marked served): the newest thing staff did wins.
  if (activeOrder && !(manual && manual.since > activeOrder.createdAt)) return { state: "seated", since: activeOrder.createdAt };
  if (manual?.status === "CLEANING") return { state: "clearing", since: manual.since };
  const recentDone = lastDoneAt && now.getTime() - lastDoneAt.getTime() < CLEARING_WINDOW_MIN * 60_000;
  if (recentDone && !(manual && manual.since > lastDoneAt)) return { state: "clearing", since: lastDoneAt };
  if (nextBooking) {
    const until = nextBooking.start.getTime() - now.getTime();
    if (until <= RESERVED_WITHIN_MIN * 60_000 && until > -NO_SHOW_AFTER_MIN * 60_000) return { state: "reserved" };
  }
  return { state: "free" };
}
