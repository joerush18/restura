"use server";

import { optionSummary } from "@restura/lib/menu/options";
import prismadb from "@restura/lib/prismadb";
import { orderCode } from "@restura/lib/orders/kitchen";
import { applyOrderRules } from "@restura/services/order.service";
import { paymentLabel } from "@restura/lib/payments/rules";

export type TrackedOrder = {
  code: string;
  status: string;
  orderType: string;
  firstName: string;
  tableName: string | null;
  total: number;
  discount: number;
  discountLabel: string | null;
  createdAt: string;
  updatedAt: string;
  /** "Paid online", "Unpaid", "Refunded"… (lib/payments/rules.ts paymentLabel) */
  payment: string;
  items: { id: string; quantity: number; title: string; detail: string }[];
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
      discount: true,
      discountLabel: true,
      createdAt: true,
      updatedAt: true,
      paymentStatus: true,
      paymentMethod: true,
      table: { select: { name: true } },
      orderItems: { select: { id: true, quantity: true, options: true, note: true, menu: { select: { title: true } } } },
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
    discount: o.discount,
    discountLabel: o.discountLabel,
    createdAt: o.createdAt.toISOString(),
    updatedAt: o.updatedAt.toISOString(),
    payment: paymentLabel(o),
    items: o.orderItems.map((i) => ({ id: i.id, quantity: i.quantity, title: i.menu.title, detail: optionSummary(i.options, i.note) })),
  };
}
