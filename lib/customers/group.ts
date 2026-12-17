// Group orders and bookings into customers. Pure (no imports) so it runs under node --test.

/** One order or booking, already trimmed to what the customer list needs. `at` is an ISO date. */
export type Visit = {
  kind: "order" | "booking";
  id: string;
  name: string;
  email: string;
  phone: string;
  at: string;
  status: string;
  amount?: number; // orders
  orderType?: string; // orders
  guests?: number; // bookings
  items?: { title: string; quantity: number }[]; // orders
};

export type Segment = "regular" | "new" | "lapsed" | "occasional";

export type Customer = {
  id: string;
  name: string;
  email: string;
  phone: string;
  orders: number; // not cancelled
  bookings: number;
  visits: number; // orders not cancelled + bookings that were seated or completed
  spent: number; // orders not cancelled
  noShows: number;
  cancelled: number;
  firstSeen: string;
  /** Newest visit that has already happened; null when they've only booked ahead. */
  lastSeen: string | null;
  /** Soonest upcoming booking that's still on. */
  nextBooking: string | null;
  favourites: { title: string; quantity: number }[];
  segment: Segment;
  history: Visit[]; // newest first
  /** In the restaurant's club (set by the action, not by grouping). */
  member?: boolean;
};

const DAY = 86400000;
const REGULAR_VISITS = 3;
const LAPSED_AFTER_DAYS = 45;
const NEW_WITHIN_DAYS = 30;

const emailKey = (e: string) => {
  const v = e.trim().toLowerCase();
  return v.includes("@") ? `e:${v}` : null;
};

/** Last 9 digits, so "0412 345 881" and "+61 412 345 881" match. Too short → null. */
export function phoneKey(p: string): string | null {
  const d = (p || "").replace(/\D/g, "");
  return d.length >= 8 ? `p:${d.slice(-9)}` : null;
}

export function segment(c: { visits: number; lastSeen: string; firstSeen: string }, now: Date): Segment {
  const since = (iso: string) => (now.getTime() - new Date(iso).getTime()) / DAY;
  if (c.visits >= 2 && since(c.lastSeen) > LAPSED_AFTER_DAYS) return "lapsed";
  if (c.visits >= REGULAR_VISITS) return "regular";
  if (since(c.firstSeen) <= NEW_WITHIN_DAYS) return "new";
  return "occasional";
}

/** "0412 ··· 881": enough to recognise, not enough to copy off a screen. */
export function maskPhone(p: string) {
  const t = (p || "").trim();
  const digits = t.replace(/\D/g, "");
  if (digits.length < 8) return t;
  return `${t.replace(/[^\d+]/g, "").slice(0, 4)} ··· ${digits.slice(-3)}`;
}

export function groupCustomers(visits: Visit[], now: Date): Customer[] {
  // Union-find over records: two records join when they share an email or phone key.
  const parent = visits.map((_, i) => i);
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  const owner = new Map<string, number>();
  visits.forEach((v, i) => {
    for (const key of [emailKey(v.email), phoneKey(v.phone)]) {
      if (!key) continue;
      const j = owner.get(key);
      if (j === undefined) owner.set(key, i);
      else parent[find(i)] = find(j);
    }
  });

  const groups = new Map<number, Visit[]>();
  visits.forEach((v, i) => {
    const r = find(i);
    groups.set(r, [...(groups.get(r) ?? []), v]);
  });

  return Array.from(groups.values()).map((list) => {
    const history = [...list].sort((a, b) => b.at.localeCompare(a.at));
    const newest = (f: (v: Visit) => string) => history.map(f).find((x) => x.trim()) ?? "";
    const liveOrders = list.filter((v) => v.kind === "order" && v.status !== "CANCELLED");
    const bookings = list.filter((v) => v.kind === "booking");
    const dishes = new Map<string, number>();
    for (const o of liveOrders) for (const it of o.items ?? []) dishes.set(it.title, (dishes.get(it.title) ?? 0) + it.quantity);

    const nowIso = now.toISOString();
    const upcoming = bookings
      .filter((b) => b.at > nowIso && (b.status === "PENDING" || b.status === "CONFIRMED"))
      .map((b) => b.at)
      .sort();
    const base = {
      visits: liveOrders.length + bookings.filter((b) => b.status === "COMPLETED" || b.status === "SEATED").length,
      firstSeen: history[history.length - 1].at,
      lastSeen: history.find((v) => v.at <= nowIso)?.at ?? null,
    };
    const email = newest((v) => v.email).trim().toLowerCase();
    return {
      id: emailKey(email) ?? phoneKey(newest((v) => v.phone)) ?? `r:${history[0].id}`,
      name: newest((v) => v.name).trim(),
      email,
      phone: newest((v) => v.phone).trim(),
      orders: liveOrders.length,
      bookings: bookings.length,
      spent: Math.round(liveOrders.reduce((s, o) => s + (o.amount ?? 0), 0) * 100) / 100,
      noShows: bookings.filter((b) => b.status === "NO_SHOW").length,
      cancelled: list.filter((v) => v.status === "CANCELLED").length,
      favourites: Array.from(dishes, ([title, quantity]) => ({ title, quantity }))
        .sort((a, b) => b.quantity - a.quantity || a.title.localeCompare(b.title))
        .slice(0, 3),
      nextBooking: upcoming[0] ?? null,
      segment: segment({ ...base, lastSeen: base.lastSeen ?? base.firstSeen }, now),
      history,
      ...base,
    };
  });
}
