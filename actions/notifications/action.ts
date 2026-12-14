"use server";

import prismadb from "@restura/lib/prismadb";
import { isOwner } from "@restura/lib/auth/owner";
import { noteSelect, notificationViews } from "@restura/services/notification.service";

export type NotificationFilter = "all" | "unread" | "orders" | "bookings" | "reviews";
const PAGE = 20;

const filterWhere = (filter: NotificationFilter) =>
  filter === "unread"
    ? { readAt: null }
    : filter === "orders"
      ? { kind: { in: ["ORDER", "ORDER_CANCELLED"] } }
      : filter === "bookings"
        ? { kind: "BOOKING" }
        : filter === "reviews"
          ? { kind: "REVIEW" }
          : {};

/** Newest first, 20 at a time (pass the last item's createdAt as `before`). Owner only. */
export async function getNotifications(businessId: string, filter: NotificationFilter = "all", before?: string) {
  if (!(await isOwner(businessId))) throw new Error("Not allowed");
  const [rows, unread] = await Promise.all([
    prismadb.notification.findMany({
      where: { businessId, ...filterWhere(filter), ...(before ? { createdAt: { lt: new Date(before) } } : {}) },
      orderBy: { createdAt: "desc" },
      take: PAGE + 1,
      select: noteSelect,
    }),
    prismadb.notification.count({ where: { businessId, readAt: null } }),
  ]);
  return { items: await notificationViews(businessId, rows.slice(0, PAGE)), unread, hasMore: rows.length > PAGE };
}

/** ids = specific alerts, or "all". */
export async function markNotificationsRead(businessId: string, ids: string[] | "all") {
  if (!(await isOwner(businessId))) throw new Error("Not allowed");
  await prismadb.notification.updateMany({
    where: { businessId, readAt: null, ...(ids === "all" ? {} : { id: { in: ids } }) },
    data: { readAt: new Date() },
  });
}

export async function deleteNotifications(businessId: string, ids: string[] | "all") {
  if (!(await isOwner(businessId))) throw new Error("Not allowed");
  await prismadb.notification.deleteMany({ where: { businessId, ...(ids === "all" ? {} : { id: { in: ids } }) } });
}

/**
 * The buttons on an alert: accept an order, confirm or decline a booking.
 * Only acts if it's still waiting, so a second tap (or another device) is harmless.
 */
export async function actOnNotification(notificationId: string, action: "accept" | "confirm" | "decline") {
  const note = await prismadb.notification.findUnique({ where: { id: notificationId } });
  if (!note || !(await isOwner(note.businessId))) throw new Error("Not allowed");

  let changed = 0;
  if (action === "accept" && note.orderId) {
    changed = (
      await prismadb.order.updateMany({
        where: { id: note.orderId, businessId: note.businessId, status: "PENDING" },
        data: { status: "CONFIRMED" },
      })
    ).count;
  } else if ((action === "confirm" || action === "decline") && note.bookingId) {
    changed = (
      await prismadb.booking.updateMany({
        where: { id: note.bookingId, businessId: note.businessId, status: "PENDING" },
        data: { status: action === "confirm" ? "CONFIRMED" : "CANCELLED" },
      })
    ).count;
  }
  await prismadb.notification.update({ where: { id: notificationId }, data: { readAt: note.readAt ?? new Date() } });
  return { changed: changed > 0 };
}
