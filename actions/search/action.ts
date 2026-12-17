"use server";

import { revalidatePath } from "next/cache";
import prismadb from "@restura/lib/prismadb";
import { assertCan, getAccess } from "@restura/lib/auth/access";
import { normalizeQuery } from "@restura/lib/search/query";
import { SHOWN } from "@restura/lib/orders/shown";
import { searchSections } from "@restura/lib/team/permissions";

const LIMIT = 5;

export type SearchResults = {
  orders: { id: string; orderNumber: string; customerName: string; total: number; status: string; createdAt: string }[];
  bookings: {
    id: string;
    bookingNumber: string;
    customerName: string;
    numberOfGuests: number;
    bookingDate: string;
    startTime: string;
    status: string;
  }[];
  menus: { id: string; title: string; price: string; isAvailable: boolean }[];
  categories: { id: string; title: string }[];
};

async function assertOwner(businessId: string) {
  const a = await getAccess(businessId);
  if (!a) throw new Error("Not allowed");
  return a;
}

/** Ids of rows whose phone, digits only, contains `digits` (phones are stored with spaces/dashes). */
async function phoneMatches(table: "orders" | "bookings", businessId: string, digits: string | null) {
  if (!digits) return [];
  const pattern = `%${digits}%`;
  const rows =
    table === "orders"
      ? await prismadb.$queryRaw<{ id: string }[]>`SELECT id FROM "orders" WHERE "businessId" = ${businessId} AND status <> 'AWAITING_PAYMENT' AND regexp_replace("customerPhone", '\\D', '', 'g') LIKE ${pattern} LIMIT ${LIMIT}`
      : await prismadb.$queryRaw<{ id: string }[]>`SELECT id FROM "bookings" WHERE "businessId" = ${businessId} AND regexp_replace("customerPhone", '\\D', '', 'g') LIKE ${pattern} LIMIT ${LIMIT}`;
  return rows.map((r) => r.id);
}

/** One search across the restaurant's orders, bookings, dishes and categories. Owner only. */
export async function searchDashboard(businessId: string, raw: string): Promise<SearchResults> {
  const me = await assertOwner(businessId);
  const show = new Set(searchSections(me.permissions));
  const q = normalizeQuery(raw);
  if (!q) return { orders: [], bookings: [], menus: [], categories: [] };
  const like = { contains: q.text, mode: "insensitive" as const };
  const [orderPhones, bookingPhones] = await Promise.all([
    phoneMatches("orders", businessId, q.digits),
    phoneMatches("bookings", businessId, q.digits),
  ]);

  const [orders, bookings, menus, categories] = await Promise.all([
    !show.has("orders") ? [] : prismadb.order.findMany({
      where: {
        businessId,
        ...SHOWN,
        OR: [{ orderNumber: like }, { customerName: like }, { customerEmail: like }, { id: { in: orderPhones } }],
      },
      select: { id: true, orderNumber: true, customerName: true, total: true, status: true, createdAt: true },
      orderBy: { createdAt: "desc" },
      take: LIMIT,
    }),
    !show.has("bookings") ? [] : prismadb.booking.findMany({
      where: {
        businessId,
        OR: [{ bookingNumber: like }, { customerName: like }, { customerEmail: like }, { id: { in: bookingPhones } }],
      },
      select: {
        id: true,
        bookingNumber: true,
        customerName: true,
        numberOfGuests: true,
        bookingDate: true,
        startTime: true,
        status: true,
      },
      orderBy: { bookingDate: "desc" },
      take: LIMIT,
    }),
    !show.has("menus") ? [] : prismadb.menu.findMany({
      where: { businessId, title: like },
      select: { id: true, title: true, price: true, isAvailable: true },
      orderBy: { title: "asc" },
      take: LIMIT,
    }),
    !show.has("categories") ? [] : prismadb.category.findMany({
      where: { businessId, title: like },
      select: { id: true, title: true },
      orderBy: { title: "asc" },
      take: LIMIT,
    }),
  ]);

  return {
    orders: orders.map((o) => ({ ...o, status: String(o.status), createdAt: o.createdAt.toISOString() })),
    bookings: bookings.map((b) => ({ ...b, status: String(b.status), bookingDate: b.bookingDate.toISOString() })),
    menus,
    categories,
  };
}

/** Today's (server day) pending orders for the palette's empty state. Owner only. */
export async function getPendingOrders(businessId: string): Promise<SearchResults["orders"]> {
  await assertCan(businessId, "orders.view");
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000); // shortcut: last 24h, not the owner's local day
  const orders = await prismadb.order.findMany({
    where: { businessId, status: "PENDING", createdAt: { gte: since } },
    select: { id: true, orderNumber: true, customerName: true, total: true, status: true, createdAt: true },
    orderBy: { createdAt: "desc" },
    take: LIMIT,
  });
  return orders.map((o) => ({ ...o, status: String(o.status), createdAt: o.createdAt.toISOString() }));
}

/** Mark a dish sold out / available. Owner only; the dish must belong to this restaurant. */
export async function setMenuAvailability(businessId: string, menuId: string, isAvailable: boolean) {
  await assertCan(businessId, "menu.availability");
  const { count } = await prismadb.menu.updateMany({
    where: { id: menuId, businessId },
    data: { isAvailable: Boolean(isAvailable) },
  });
  if (count !== 1) throw new Error("Dish not found");
  revalidatePath(`/restaurant/${businessId}`, "layout");
  revalidatePath(`/${businessId}`, "layout");
}
