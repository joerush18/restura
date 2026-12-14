// Pure analytics maths: no imports, so `node --test lib/analytics/aggregate.test.mts` runs it directly.

export type Period = "today" | "7d" | "30d" | "90d";
export const PERIODS: Period[] = ["today", "7d", "30d", "90d"];

export type OrderRow = {
  createdAt: Date;
  total: number;
  status: string;
  orderType: string;
  customerEmail: string | null;
  customerPhone: string | null;
  items: { quantity: number; total: number; title: string; category: string | null }[];
};

export type Kpi = { value: number; change: number | null };
export type Analytics = {
  kpis: { revenue: Kpi; orders: Kpi; aov: Kpi; rating: Kpi };
  trend: { label: string; revenue: number }[];
  categories: { name: string; revenue: number }[];
  hours: { hour: number; orders: number }[];
  types: { type: string; orders: number }[];
  topDishes: { title: string; quantity: number; revenue: number }[];
  repeatRate: number | null;
  kept: number;
};

export const COMMISSION_RATE = 0.25;
const DAY = 86_400_000;
const DAYS: Record<Period, number> = { today: 1, "7d": 7, "30d": 30, "90d": 90 };

/** tzOffsetMin is the browser's Date.getTimezoneOffset() (Sydney = -660). */
const toLocal = (d: Date, tz: number) => new Date(d.getTime() - tz * 60_000);
const localMidnight = (d: Date, tz: number) => {
  const l = toLocal(d, tz);
  return Date.UTC(l.getUTCFullYear(), l.getUTCMonth(), l.getUTCDate()) + tz * 60_000;
};

/** Current period = the last N whole local days (today: since midnight); previous = the N days before, cut at the same elapsed time. */
export function periodRange(period: Period, now: Date, tzOffsetMin: number) {
  const days = DAYS[period];
  const start = localMidnight(now, tzOffsetMin) - (days - 1) * DAY;
  const prevStart = start - days * DAY;
  return {
    start: new Date(start),
    end: now,
    prevStart: new Date(prevStart),
    prevEnd: new Date(prevStart + (now.getTime() - start)),
  };
}

const change = (cur: number, prev: number) => (prev === 0 ? null : (cur - prev) / prev);
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const round2 = (n: number) => Math.round(n * 100) / 100;
const live = (rows: OrderRow[]) => rows.filter((o) => o.status !== "CANCELLED");
const customerKey = (o: OrderRow) =>
  o.customerEmail?.trim().toLowerCase() || o.customerPhone?.replace(/\D/g, "") || null;

export function aggregate(input: {
  period: Period;
  tzOffsetMin: number;
  now: Date;
  current: OrderRow[];
  previous: OrderRow[];
  ratings: number[];
  prevRatings: number[];
}): Analytics {
  const { period, tzOffsetMin: tz, now } = input;
  const cur = live(input.current);
  const prev = live(input.previous);
  const revenue = cur.reduce((s, o) => s + o.total, 0);
  const prevRevenue = prev.reduce((s, o) => s + o.total, 0);
  const aov = cur.length ? revenue / cur.length : 0;
  const prevAov = prev.length ? prevRevenue / prev.length : 0;

  // Trend: 24 hourly buckets for today, otherwise one per local day.
  const { start } = periodRange(period, now, tz);
  const hourly = period === "today";
  const trend = Array.from({ length: hourly ? 24 : DAYS[period] }, (_, i) => ({
    label: hourly
      ? `${i}:00`
      : new Date(start.getTime() - tz * 60_000 + i * DAY).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          timeZone: "UTC",
        }),
    revenue: 0,
  }));
  const hours = Array.from({ length: 24 }, (_, hour) => ({ hour, orders: 0 }));
  const types = new Map<string, number>([["DINE_IN", 0], ["TAKEAWAY", 0], ["DELIVERY", 0]]);
  const categories = new Map<string, number>();
  const dishes = new Map<string, { title: string; quantity: number; revenue: number }>();
  const customers = new Map<string, number>();

  for (const o of cur) {
    const hour = toLocal(o.createdAt, tz).getUTCHours();
    const idx = hourly ? hour : Math.floor((localMidnight(o.createdAt, tz) - start.getTime()) / DAY);
    if (trend[idx]) trend[idx].revenue = round2(trend[idx].revenue + o.total);
    hours[hour].orders++;
    types.set(o.orderType, (types.get(o.orderType) ?? 0) + 1);
    const key = customerKey(o);
    if (key) customers.set(key, (customers.get(key) ?? 0) + 1);
    for (const it of o.items) {
      const cat = it.category ?? "Uncategorised";
      categories.set(cat, round2((categories.get(cat) ?? 0) + it.total));
      const d = dishes.get(it.title) ?? { title: it.title, quantity: 0, revenue: 0 };
      d.quantity += it.quantity;
      d.revenue = round2(d.revenue + it.total);
      dishes.set(it.title, d);
    }
  }

  const rating = avg(input.ratings);
  const prevRating = avg(input.prevRatings);
  return {
    kpis: {
      revenue: { value: round2(revenue), change: change(revenue, prevRevenue) },
      orders: { value: cur.length, change: change(cur.length, prev.length) },
      aov: { value: round2(aov), change: change(aov, prevAov) },
      rating: { value: Math.round(rating * 10) / 10, change: input.ratings.length ? change(rating, prevRating) : null },
    },
    trend,
    categories: Array.from(categories, ([name, revenue]) => ({ name, revenue })).sort((a, b) => b.revenue - a.revenue),
    hours,
    types: Array.from(types, ([type, orders]) => ({ type, orders })),
    topDishes: Array.from(dishes.values())
      .sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue)
      .slice(0, 5),
    repeatRate: customers.size
      ? Array.from(customers.values()).filter((n) => n > 1).length / customers.size
      : null,
    kept: round2(revenue * COMMISSION_RATE),
  };
}
