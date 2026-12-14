"use server";

import prismadb from "@restura/lib/prismadb";
import { orderCode } from "@restura/lib/orders/kitchen";
import { applyOrderRules } from "@restura/services/order.service";

export type TrackedOrder = {
  code: string;
  status: string;
  orderType: string;
  firstName: string;
  tableName: string | null;
  total: number;
  createdAt: string;
  updatedAt: string;
  items: { id: string; quantity: number; title: string }[];
};

/**
 * Public: anyone holding the order code can see its progress. Returns only what
 * a tracker needs (no phone, email or address). Null when no such order.
 */
export async function trackOrder(businessId: string, input: string): Promise<TrackedOrder | null> {
  const code = orderCode(input);
  if (!code || typeof businessId !== "string") return null;
  await applyOrderRules(businessId);
  const o = await prismadb.order.findFirst({
    where: { businessId, orderNumber: { endsWith: `-${code}` } },
    select: {
      status: true,
      orderType: true,
      customerName: true,
      total: true,
      createdAt: true,
      updatedAt: true,
      table: { select: { name: true } },
      orderItems: { select: { id: true, quantity: true, menu: { select: { title: true } } } },
    },
  });
  if (!o) return null;
  return {
    code,
    status: String(o.status),
    orderType: String(o.orderType),
    firstName: o.customerName.trim().split(/\s+/)[0] ?? "",
    tableName: o.table?.name ?? null,
    total: o.total,
    createdAt: o.createdAt.toISOString(),
    updatedAt: o.updatedAt.toISOString(),
    items: o.orderItems.map((i) => ({ id: i.id, quantity: i.quantity, title: i.menu.title })),
  };
}
