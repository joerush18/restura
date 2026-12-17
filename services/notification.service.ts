import prismadb from "@restura/lib/prismadb";
import { bookingNote, cancelledNote, orderNote, reviewNote } from "@restura/lib/notifications/content";
import { ACCEPT_WITHIN_MIN } from "@restura/lib/orders/kitchen";
import { SHOWN } from "@restura/lib/orders/shown";

type NewNote = {
  businessId: string;
  kind: "ORDER" | "BOOKING" | "ORDER_CANCELLED" | "REVIEW";
  title: string;
  body: string;
  orderId?: string;
  bookingId?: string;
  reviewId?: string;
};

/** Never lets a failed alert undo the order, booking or review that caused it. */
async function save(notes: NewNote[]) {
  if (!notes.length) return;
  try {
    await prismadb.notification.createMany({ data: notes });
  } catch (e) {
    console.error("Couldn't save notification", e);
  }
}

export function notifyOrder(o: {
  id: string;
  businessId: string;
  orderType: string;
  customerName: string;
  total: number;
  tableName: string | null;
  items: { title: string; quantity: number }[];
}) {
  return save([{ businessId: o.businessId, kind: "ORDER", orderId: o.id, ...orderNote(o) }]);
}

export function notifyBooking(b: {
  id: string;
  businessId: string;
  bookingDate: Date;
  startTime: string;
  numberOfGuests: number;
  customerName: string;
}) {
  return save([{ businessId: b.businessId, kind: "BOOKING", bookingId: b.id, ...bookingNote({ ...b, date: b.bookingDate }) }]);
}

export function notifyReview(r: { id: string; businessId: string; rating: number; comment: string; customerName: string }) {
  return save([{ businessId: r.businessId, kind: "REVIEW", reviewId: r.id, ...reviewNote(r) }]);
}

export function notifyCancelled(orders: { id: string; businessId: string; orderNumber: string; customerName: string }[]) {
  return save(
    orders.map((o) => ({
      businessId: o.businessId,
      kind: "ORDER_CANCELLED" as const,
      orderId: o.id,
      ...cancelledNote({ ...o, minutes: ACCEPT_WITHIN_MIN }),
    }))
  );
}

export type NotificationView = {
  id: string;
  kind: string;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
  href: string;
  /** The one-tap action still open on it, if any. */
  action: "accept" | "confirm" | null;
};

type Row = {
  id: string;
  kind: string;
  title: string;
  body: string;
  createdAt: Date;
  readAt: Date | null;
  orderId: string | null;
  bookingId: string | null;
};

/** Adds where each alert links to and whether its order/booking still needs a decision. */
export async function notificationViews(businessId: string, rows: Row[]): Promise<NotificationView[]> {
  const orderIds = rows.flatMap((r) => (r.orderId ? [r.orderId] : []));
  const bookingIds = rows.flatMap((r) => (r.bookingId ? [r.bookingId] : []));
  const [orders, bookings] = await Promise.all([
    orderIds.length
      ? prismadb.order.findMany({ where: { businessId, ...SHOWN, id: { in: orderIds } }, select: { id: true, orderNumber: true, status: true } })
      : [],
    bookingIds.length
      ? prismadb.booking.findMany({ where: { businessId, id: { in: bookingIds } }, select: { id: true, bookingNumber: true, status: true } })
      : [],
  ]);
  const order = new Map(orders.map((o) => [o.id, o]));
  const booking = new Map(bookings.map((b) => [b.id, b]));
  const base = `/${businessId}`;

  return rows.map((r) => {
    const o = r.orderId ? order.get(r.orderId) : undefined;
    const b = r.bookingId ? booking.get(r.bookingId) : undefined;
    const href = o
      ? `${base}/orders?q=${encodeURIComponent(o.orderNumber)}`
      : b
        ? `${base}/bookings?q=${encodeURIComponent(b.bookingNumber)}`
        : r.kind === "REVIEW"
          ? `${base}/reviews`
          : `${base}/notifications`;
    const action = r.kind === "ORDER" && o?.status === "PENDING" ? "accept" : b?.status === "PENDING" ? "confirm" : null;
    return {
      id: r.id,
      kind: r.kind,
      title: r.title,
      body: r.body,
      createdAt: r.createdAt.toISOString(),
      read: !!r.readAt,
      href,
      action,
    };
  });
}

export const noteSelect = {
  id: true,
  kind: true,
  title: true,
  body: true,
  createdAt: true,
  readAt: true,
  orderId: true,
  bookingId: true,
} as const;

/** Stripe refused a refund (e.g. the account was disconnected): the owner refunds it by hand. */
export function notifyRefundFailed(o: { id: string; businessId: string; code: string; total: number }) {
  return save([
    {
      businessId: o.businessId,
      kind: "ORDER_CANCELLED",
      orderId: o.id,
      title: `Refund failed for order #${o.code}`,
      body: `The $${o.total.toFixed(2)} payment couldn't be refunded automatically. Refund it in your Stripe dashboard.`,
    },
  ]);
}
