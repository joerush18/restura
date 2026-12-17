// Wording and next steps for the dashboard's booking card. Pure (no imports) so it runs under node --test.

/** "Today", "Tomorrow", "In 4 days", "6 days ago". Booking dates are UTC midnight of the booked day. */
export function whenLabel(bookingDateISO: string, now: Date): string {
  const booked = Date.parse(bookingDateISO.slice(0, 10)); // UTC midnight of the booked day
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.round((booked - today) / 86_400_000);
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days === -1) return "Yesterday";
  return days > 0 ? `In ${days} days` : `${-days} days ago`;
}

export type Step = { status: string; label: string; main?: boolean; danger?: boolean };

const STEPS: Record<string, Step[]> = {
  PENDING: [
    { status: "CONFIRMED", label: "Confirm booking", main: true },
    { status: "CANCELLED", label: "Decline", danger: true },
  ],
  CONFIRMED: [
    { status: "SEATED", label: "Guests arrived", main: true },
    { status: "NO_SHOW", label: "No-show" },
    { status: "CANCELLED", label: "Cancel", danger: true },
  ],
  SEATED: [{ status: "COMPLETED", label: "Mark finished", main: true }],
};

/** What the owner can do next from this status; finished bookings get none. */
export const nextSteps = (status: string): Step[] => STEPS[status] ?? [];
