"use server";

import prismadb from "@restura/lib/prismadb";
import { allowed } from "@restura/lib/auth/access";
import { requireFeature } from "@restura/lib/plans/server";
import { groupCustomers, type Customer, type Visit } from "@restura/lib/customers/group";
import { SHOWN } from "@restura/lib/orders/shown";

/** Everyone who has ordered or booked, grouped by email/phone. Owner only. */
export async function getCustomers(businessId: string): Promise<Customer[]> {
  if (!(await allowed(businessId, "customers.view"))) throw new Error("Not allowed");
  await requireFeature(businessId, "customers");
  // shortcut: loads every order and booking; fine for thousands, paginate in SQL beyond that.
  const [orders, bookings, members] = await Promise.all([
    prismadb.order.findMany({
      where: { businessId, ...SHOWN },
      select: {
        id: true,
        orderNumber: true,
        customerName: true,
        customerEmail: true,
        customerPhone: true,
        createdAt: true,
        status: true,
        total: true,
        orderType: true,
        orderItems: { select: { quantity: true, menu: { select: { title: true } } } },
      },
    }),
    prismadb.booking.findMany({
      where: { businessId },
      select: {
        id: true,
        customerName: true,
        customerEmail: true,
        customerPhone: true,
        bookingDate: true,
        startTime: true,
        status: true,
        numberOfGuests: true,
      },
    }),
    prismadb.member.findMany({ where: { businessId }, select: { email: true } }),
  ]);
  const club = new Set(members.map((m) => m.email));

  const visits: Visit[] = [
    ...orders.map((o) => ({
      kind: "order" as const,
      id: o.orderNumber,
      name: o.customerName,
      email: o.customerEmail,
      phone: o.customerPhone,
      at: o.createdAt.toISOString(),
      status: o.status,
      amount: o.total,
      orderType: o.orderType,
      items: o.orderItems.map((i) => ({ title: i.menu.title, quantity: i.quantity })),
    })),
    ...bookings.map((b) => ({
      kind: "booking" as const,
      id: b.id,
      name: b.customerName,
      email: b.customerEmail,
      phone: b.customerPhone,
      // Booking day is stored as UTC midnight and the time as local "HH:MM": close enough for "last seen".
      at: `${b.bookingDate.toISOString().slice(0, 10)}T${/^\d\d:\d\d$/.test(b.startTime) ? b.startTime : "00:00"}:00.000Z`,
      status: b.status,
      guests: b.numberOfGuests,
    })),
  ];
  return groupCustomers(visits, new Date())
    .map((c) => ({ ...c, member: club.has(c.email.trim().toLowerCase()) }))
    .sort((a, b) => b.spent - a.spent || b.visits - a.visits);
}
