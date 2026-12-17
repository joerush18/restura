"use server";

import prismadb from "@restura/lib/prismadb";
import { allowed } from "@restura/lib/auth/access";
import { requireFeature } from "@restura/lib/plans/server";
import {
  aggregate,
  periodRange,
  PERIODS,
  type Analytics,
  type OrderRow,
  type Period,
} from "@restura/lib/analytics/aggregate";
import { SHOWN } from "@restura/lib/orders/shown";

async function load(businessId: string, period: Period, tzOffsetMin: number) {
  if (!(await allowed(businessId, "analytics.view"))) throw new Error("Not allowed");
  await requireFeature(businessId, "analytics");
  if (!PERIODS.includes(period)) throw new Error("Bad period");
  const tz = Number.isFinite(tzOffsetMin) ? Math.max(-840, Math.min(840, tzOffsetMin)) : 0;
  const now = new Date();
  const range = periodRange(period, now, tz);

  const [orders, reviews] = await Promise.all([
    prismadb.order.findMany({
      where: { businessId, ...SHOWN, createdAt: { gte: range.prevStart } },
      orderBy: { createdAt: "desc" },
      select: {
        orderNumber: true,
        createdAt: true,
        total: true,
        status: true,
        orderType: true,
        customerName: true,
        customerEmail: true,
        customerPhone: true,
        orderItems: {
          select: {
            quantity: true,
            total: true,
            menu: { select: { title: true, categories: { select: { title: true }, take: 1 } } },
          },
        },
      },
    }),
    prismadb.review.findMany({
      where: { businessId, createdAt: { gte: range.prevStart } },
      select: { rating: true, createdAt: true },
    }),
  ]);

  const isCurrent = (d: Date) => d >= range.start;
  const isPrevious = (d: Date) => d >= range.prevStart && d < range.prevEnd;
  const rows = orders.map((o) => ({
    raw: o,
    row: {
      createdAt: o.createdAt,
      total: o.total,
      status: String(o.status),
      orderType: String(o.orderType),
      customerEmail: o.customerEmail,
      customerPhone: o.customerPhone,
      items: o.orderItems.map((i) => ({
        quantity: i.quantity,
        total: i.total,
        title: i.menu?.title ?? "Removed item",
        category: i.menu?.categories[0]?.title ?? null,
      })),
    } satisfies OrderRow,
  }));
  return { now, tz, period, rows, reviews, isCurrent, isPrevious };
}

/** Real numbers for the Analytics page. Owner only. */
export async function getAnalytics(
  businessId: string,
  period: Period,
  tzOffsetMin: number
): Promise<Analytics> {
  const { now, tz, rows, reviews, isCurrent, isPrevious } = await load(businessId, period, tzOffsetMin);
  return aggregate({
    period,
    tzOffsetMin: tz,
    now,
    current: rows.filter((r) => isCurrent(r.row.createdAt)).map((r) => r.row),
    previous: rows.filter((r) => isPrevious(r.row.createdAt)).map((r) => r.row),
    ratings: reviews.filter((r) => isCurrent(r.createdAt)).map((r) => r.rating),
    prevRatings: reviews.filter((r) => isPrevious(r.createdAt)).map((r) => r.rating),
  });
}

/** The period's orders as CSV (all statuses, newest first). Owner only. */
export async function getAnalyticsCsv(
  businessId: string,
  period: Period,
  tzOffsetMin: number
): Promise<string> {
  const { rows, isCurrent, tz } = await load(businessId, period, tzOffsetMin);
  const localTime = (d: Date) => new Date(d.getTime() - tz * 60_000).toISOString().slice(0, 16).replace("T", " ");
  // Names come from public forms: a leading = + - @ would run as a spreadsheet formula.
  const cell = (v: unknown) => {
    const s = String(v ?? "");
    return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
  };
  const lines = rows
    .filter((r) => isCurrent(r.row.createdAt))
    .map(({ raw, row }) =>
      [
        raw.orderNumber,
        localTime(row.createdAt),
        row.status,
        row.orderType,
        raw.customerName,
        row.items.map((i) => `${i.quantity}× ${i.title}`).join("; "),
        row.total.toFixed(2),
      ]
        .map(cell)
        .join(",")
    );
  return [["Order #", "Date (local)", "Status", "Type", "Customer", "Items", "Total"].map(cell).join(","), ...lines].join("\n");
}
