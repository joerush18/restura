import prismadb from "@restura/lib/prismadb";
import { OrderStatus } from "@prisma/client";
import { randomBytes } from "crypto";
import { priceItems, resolveTable, OrderInputError } from "@restura/lib/orders/price";
import { autoCutoffs } from "@restura/lib/orders/kitchen";
import { notifyCancelled, notifyOrder } from "@restura/services/notification.service";

export interface CreateOrderData {
  businessId: string;
  orderType: "DINE_IN" | "TAKEAWAY" | "DELIVERY";
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryAddress?: string;
  deliveryInstructions?: string;
  tableId?: string | null;
  items: Array<{ menuId: string; quantity: number; price?: number }>; // price ignored: read from the menu
}

export async function createOrder(data: CreateOrderData) {
  // No select: a server running an older Prisma client must still be able to take orders.
  const business = await prismadb.business.findUnique({ where: { id: data.businessId } });
  if (!business) throw new OrderInputError("Restaurant not found.");
  // Only an explicit "off" pauses ordering; a missing value never blocks orders.
  if (business.acceptingOrders === false) throw new OrderInputError("We're not taking online orders right now.");
  // Prices and availability come from the database, never from the client.
  const menus = await prismadb.menu.findMany({
    where: { businessId: data.businessId, id: { in: data.items.map((i) => i.menuId) } },
    select: { id: true, title: true, price: true, isAvailable: true },
  });
  const { lines, subtotal } = priceItems(data.items, menus);
  const tables =
    data.orderType === "DINE_IN"
      ? await prismadb.table.findMany({ where: { businessId: data.businessId, isActive: true }, select: { id: true, name: true } })
      : [];
  const tableId = resolveTable(data.orderType, data.tableId, tables);
  const deliveryCharge = data.orderType === "DELIVERY" ? 10 : 0;
  const total = subtotal + deliveryCharge;
  // The last part is the code customers track with, so it must be unguessable.
  const orderNumber = `ORD-${Date.now()}-${randomBytes(5).toString("hex").toUpperCase()}`;

  const order = await prismadb.order.create({
    data: {
      orderNumber,
      orderType: data.orderType,
      subtotal,
      deliveryCharge,
      total,
      customerName: data.customerName,
      customerEmail: data.customerEmail,
      customerPhone: data.customerPhone,
      deliveryAddress: data.deliveryAddress,
      deliveryInstructions: data.deliveryInstructions,
      businessId: data.businessId,
      tableId,
      orderItems: {
        create: lines,
      },
    },
    include: { orderItems: { include: { menu: true } } },
  });
  await notifyOrder({
    ...order,
    tableName: tables.find((t) => t.id === tableId)?.name ?? null,
    items: order.orderItems.map((i) => ({ title: i.menu.title, quantity: i.quantity })),
  });
  return order;
}

/**
 * Automatic status rules, applied whenever someone looks (dashboard poll or a
 * customer's tracker) instead of on a timer: Vercel has no always-on worker.
 */
export async function applyOrderRules(businessId: string) {
  const { cancelPendingBefore, finishReadyBefore } = autoCutoffs(new Date());
  // updatedAt = when it was marked ready. Delivery stays until "Sent out".
  await prismadb.order.updateMany({
    where: { businessId, status: "READY", orderType: { not: "DELIVERY" }, updatedAt: { lt: finishReadyBefore } },
    data: { status: "DELIVERED" },
  });

  // Cancel one by one, still-pending only, so two dashboards polling at once
  // can't both cancel (and alert about) the same order.
  const overdue = await prismadb.order.findMany({
    where: { businessId, status: "PENDING", createdAt: { lt: cancelPendingBefore } },
    select: { id: true, businessId: true, orderNumber: true, customerName: true },
    take: 50,
  });
  const cancelled = [];
  for (const o of overdue) {
    const r = await prismadb.order.updateMany({ where: { id: o.id, status: "PENDING" }, data: { status: "CANCELLED" } });
    if (r.count) cancelled.push(o);
  }
  await notifyCancelled(cancelled);
}

export async function getOrdersByBusiness(businessId: string) {
  return prismadb.order.findMany({
    where: { businessId },
    include: { orderItems: { include: { menu: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function getOrderById(id: string) {
  return prismadb.order.findUnique({
    where: { id },
    include: { orderItems: { include: { menu: true } }, business: true },
  });
}

export async function updateOrderStatus(id: string, status: OrderStatus) {
  return prismadb.order.update({ where: { id }, data: { status } });
}
