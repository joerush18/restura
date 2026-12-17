"use server";

import prismadb from "@restura/lib/prismadb";
import { allowed } from "@restura/lib/auth/access";
import { applyOrderRules, getOrdersByBusiness } from "@restura/services/order.service";
import { LIVE_OVERLAP_MS } from "@restura/lib/configs/polling";
import { applyBookingRules } from "@restura/services/booking.service";
import { noteSelect, notificationViews, type NotificationView } from "@restura/services/notification.service";
import { SHOWN } from "@restura/lib/orders/shown";

/** Full order list for dashboard pages. Owner only. */
export async function getDashboardOrders(businessId: string) {
  if (!(await allowed(businessId, "orders.view"))) throw new Error("Not allowed");
  return getOrdersByBusiness(businessId);
}

/** Restaurant name, address and phone for the top of a receipt. Owner only. */
export async function getReceiptHeader(businessId: string) {
  if (!(await allowed(businessId, "orders.view"))) throw new Error("Not allowed");
  return prismadb.business.findUnique({ where: { id: businessId }, select: { name: true, address: true, phone: true } });
}

export type LiveOrder = {
  id: string;
  orderNumber: string;
  customerName: string;
  total: number;
  status: string;
  createdAt: string;
};
export type LiveBooking = {
  id: string;
  bookingNumber: string;
  customerName: string;
  numberOfGuests: number;
  startTime: string;
  status: string;
  createdAt: string;
};
export type LiveActivity = {
  /** Server clock; send it back as `since` next time. */
  now: string;
  orders: LiveOrder[];
  bookings: LiveBooking[];
  notifications: NotificationView[];
  /** Only present when orders changed (or on the first call). */
  pendingOrders?: number;
};

/**
 * The cheap check behind live updates: orders and bookings created or changed
 * since `since`. With no `since` it only returns the server time and the
 * pending count, to set a baseline. Owner only.
 */
export async function getActivitySince(businessId: string, since: string | null, tzOffsetMin = 0): Promise<LiveActivity> {
  if (!(await allowed(businessId, "orders.view"))) throw new Error("Not allowed");
  await applyOrderRules(businessId);
  await applyBookingRules(businessId, tzOffsetMin);
  const now = new Date();

  if (!since) {
    const pendingOrders = await prismadb.order.count({ where: { businessId, status: "PENDING" } });
    return { now: now.toISOString(), orders: [], bookings: [], notifications: [], pendingOrders };
  }

  const after = new Date(new Date(since).getTime() - LIVE_OVERLAP_MS);
  const [orders, bookings, notes] = await Promise.all([
    prismadb.order.findMany({
      where: { businessId, ...SHOWN, updatedAt: { gt: after } },
      select: { id: true, orderNumber: true, customerName: true, total: true, status: true, createdAt: true },
      orderBy: { updatedAt: "asc" },
      take: 50,
    }),
    prismadb.booking.findMany({
      where: { businessId, updatedAt: { gt: after } },
      select: {
        id: true,
        bookingNumber: true,
        customerName: true,
        numberOfGuests: true,
        startTime: true,
        status: true,
        createdAt: true,
      },
      orderBy: { updatedAt: "asc" },
      take: 50,
    }),
    prismadb.notification.findMany({
      where: { businessId, createdAt: { gt: after } },
      orderBy: { createdAt: "asc" },
      take: 20,
      select: noteSelect,
    }),
  ]);

  const pendingOrders = orders.length
    ? await prismadb.order.count({ where: { businessId, status: "PENDING" } })
    : undefined;

  return {
    now: now.toISOString(),
    orders: orders.map((o) => ({ ...o, status: String(o.status), createdAt: o.createdAt.toISOString() })),
    bookings: bookings.map((b) => ({ ...b, status: String(b.status), createdAt: b.createdAt.toISOString() })),
    notifications: await notificationViews(businessId, notes),
    pendingOrders,
  };
}
