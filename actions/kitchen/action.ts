"use server";

import { optionSummary } from "@restura/lib/menu/options";
import prismadb from "@restura/lib/prismadb";
import { allowed } from "@restura/lib/auth/access";

export type KitchenTicket = {
  id: string;
  orderNumber: string;
  status: string;
  orderType: string;
  customerName: string;
  deliveryInstructions: string | null;
  tableId: string | null;
  tableName: string | null;
  createdAt: string;
  paymentStatus: string;
  paymentMethod: string | null;
  items: { id: string; quantity: number; title: string; prepMinutes: number; detail: string }[];
};

/** Orders the kitchen still has to deal with, oldest first. Owner only. */
export async function getKitchenTickets(businessId: string): Promise<KitchenTicket[]> {
  if (!(await allowed(businessId, "kitchen.view"))) throw new Error("Not allowed");
  const orders = await prismadb.order.findMany({
    where: { businessId, status: { in: ["PENDING", "CONFIRMED", "PREPARING", "READY"] } },
    orderBy: { createdAt: "asc" },
    take: 100,
    select: {
      id: true,
      orderNumber: true,
      status: true,
      orderType: true,
      customerName: true,
      deliveryInstructions: true,
      createdAt: true,
      tableId: true,
      paymentStatus: true,
      paymentMethod: true,
      table: { select: { name: true } },
      orderItems: { select: { id: true, quantity: true, options: true, note: true, menu: { select: { title: true, preparationTime: true } } } },
    },
  });
  return orders.map((o) => ({
    id: o.id,
    orderNumber: o.orderNumber,
    status: String(o.status),
    orderType: String(o.orderType),
    customerName: o.customerName,
    deliveryInstructions: o.deliveryInstructions || null,
    tableId: o.tableId,
    tableName: o.table?.name ?? null,
    createdAt: o.createdAt.toISOString(),
    paymentStatus: String(o.paymentStatus),
    paymentMethod: o.paymentMethod,
    items: o.orderItems.map((i) => ({ id: i.id, quantity: i.quantity, title: i.menu.title, prepMinutes: i.menu.preparationTime, detail: optionSummary(i.options, i.note) })),
  }));
}

/** Whether the storefront takes online orders right now. Owner only. */
export async function getAcceptingOrders(businessId: string) {
  if (!(await allowed(businessId, "kitchen.view"))) throw new Error("Not allowed");
  const b = await prismadb.business.findUnique({ where: { id: businessId }, select: { acceptingOrders: true } });
  return b?.acceptingOrders !== false;
}

export async function setAcceptingOrders(businessId: string, accepting: boolean) {
  if (!(await allowed(businessId, "kitchen.pause"))) throw new Error("Not allowed");
  await prismadb.business.update({ where: { id: businessId }, data: { acceptingOrders: accepting } });
  return accepting;
}
