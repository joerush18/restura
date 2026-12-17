// The opening-hours editor's rules. Pure (no imports) so it runs under node --test.
// A day is open when it has a row that is switched on; no row or switched off means closed.

export const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export type Row = { id: string; day: string; start: string; end: string; isActive: boolean };
export type DayHours = { day: string; open: boolean; start: string; end: string; id?: string };

const DEFAULT = { start: "09:00", end: "17:00" };

/** The stored rows as a full Monday-to-Sunday week. */
export function toWeek(rows: Row[]): DayHours[] {
  return DAYS.map((day) => {
    const r = rows.find((x) => x.day.toLowerCase() === day.toLowerCase());
    return r ? { day, open: r.isActive, start: r.start, end: r.end, id: r.id } : { day, open: false, ...DEFAULT };
  });
}

/** What's wrong with a day's hours, or null. A closing time before opening means after midnight. */
export function dayError(d: Pick<DayHours, "open" | "start" | "end">): string | null {
  if (!d.open) return null;
  if (!d.start || !d.end) return "Choose both times.";
  if (d.start === d.end) return "Opening and closing can't be the same time.";
  return null;
}

/** The smallest set of writes that turns the stored rows into this week. */
export function planSave(rows: Row[], week: DayHours[]) {
  const creates: { day: string; start: string; end: string }[] = [];
  const updates: { id: string; start: string; end: string; isActive: boolean }[] = [];
  for (const d of week) {
    const r = d.id ? rows.find((x) => x.id === d.id) : undefined;
    if (!r) {
      if (d.open) creates.push({ day: d.day, start: d.start, end: d.end });
    } else if (r.isActive !== d.open || (d.open && (r.start !== d.start || r.end !== d.end))) {
      updates.push({ id: r.id, start: d.start, end: d.end, isActive: d.open });
    }
  }
  return { creates, updates };
}

/** "Open 6 days · closed Sunday" */
export function summary(week: DayHours[]): string {
  const closed = week.filter((d) => !d.open);
  if (!closed.length) return "Open every day";
  if (closed.length === week.length) return "Closed every day";
  const open = week.length - closed.length;
  return `Open ${open} ${open === 1 ? "day" : "days"} · closed ${closed.length === 1 ? closed[0].day : closed.length}`;
}
