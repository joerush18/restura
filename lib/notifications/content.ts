// Notification wording. Pure (no imports) so it runs under node --test.

const money = (n: number) => `$${n.toFixed(2)}`;
const first = (name: string) => name.trim().split(/\s+/)[0] || "Guest";
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "19:30" → "7:30 pm" */
function clock(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  if (Number.isNaN(h)) return hhmm;
  return `${h % 12 || 12}:${String(m || 0).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}

export function orderNote(o: {
  orderType: string;
  tableName: string | null;
  customerName: string;
  total: number;
  items: { title: string; quantity: number }[];
}) {
  const where = o.orderType === "DINE_IN" ? o.tableName ?? "Dine in" : o.orderType === "TAKEAWAY" ? "Pickup" : "Delivery";
  const shown = o.items.slice(0, 3).map((i) => (i.quantity > 1 ? `${i.quantity}× ${i.title}` : i.title));
  const more = o.items.length > 3 ? ` +${o.items.length - 3} more` : "";
  return { title: `New order · ${where}`, body: `${shown.join(", ")}${more} · ${money(o.total)} · ${first(o.customerName)}` };
}

export function bookingNote(b: { date: Date; startTime: string; numberOfGuests: number; customerName: string }) {
  // Booking dates are stored as UTC midnight of the chosen day, so read them in UTC.
  const d = new Date(b.date);
  const when = `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}, ${clock(b.startTime)}`;
  return {
    title: `Booking request · ${b.numberOfGuests} ${b.numberOfGuests === 1 ? "guest" : "guests"}`,
    body: `${when} · ${first(b.customerName)}`,
  };
}

export function cancelledNote(o: { orderNumber: string; customerName: string; minutes: number }) {
  const code = o.orderNumber.split("-").pop();
  return {
    title: "Order auto-cancelled",
    body: `#${code} for ${first(o.customerName)} wasn't accepted within ${o.minutes} minutes.`,
  };
}

export function reviewNote(r: { rating: number; comment: string; customerName: string }) {
  const text = r.comment.trim();
  const quote = text.length > 45 ? `${text.slice(0, 45).replace(/\s+\S*$/, "")}…` : text;
  const stars = "★".repeat(Math.max(1, Math.min(5, Math.round(r.rating))));
  return { title: `New review · ${stars}`, body: `${quote ? `“${quote}” · ` : ""}${first(r.customerName)}` };
}
