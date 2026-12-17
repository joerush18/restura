"use server";

import { logOrderPayment } from "@restura/services/activity.service";
import { OrderStatus } from "@prisma/client";
import prismadb from "@restura/lib/prismadb";
import { allowed } from "@restura/lib/auth/access";
import { updateOrderStatus as serviceUpdateOrderStatus } from "@restura/services/order.service";

/** A table order paid at the counter: staff record how. Only from Unpaid. */
export async function markPaidAtCounter(orderId: string, method: "CASH" | "CARD") {
  if (method !== "CASH" && method !== "CARD") throw new Error("Invalid method");
  const order = await prismadb.order.findUnique({ where: { id: orderId }, select: { businessId: true } });
  if (!order || !(await allowed(order.businessId, "bills.pay"))) throw new Error("Not allowed");
  const r = await prismadb.order.updateMany({
    where: { id: orderId, paymentStatus: "UNPAID", status: { not: "AWAITING_PAYMENT" }, NOT: { bill: { status: "OPEN" } } }, // open-bill rounds are paid with the bill
    data: { paymentStatus: "PAID", paymentMethod: method, paidAt: new Date() },
  });
  if (!r.count) throw new Error("This order is already paid");
  await logOrderPayment(orderId, `Paid at counter · ${method === "CASH" ? "cash" : "card"}`);
}

export async function updateOrderStatus(orderId: string, status: OrderStatus) {
  const order = await prismadb.order.findUnique({ where: { id: orderId }, select: { businessId: true, status: true } });
  if (!order || !(await allowed(order.businessId, status === "CANCELLED" ? "orders.cancel" : "orders.status"))) throw new Error("Not allowed");
  if (!Object.values(OrderStatus).includes(status) || status === "AWAITING_PAYMENT") throw new Error("Invalid status");
  if (order.status === "AWAITING_PAYMENT") throw new Error("This order isn't paid yet");
  try {
    return await serviceUpdateOrderStatus(orderId, status);
  } catch (error) {
    throw new Error(
      `Failed to update order status: ${(error as Error).message}`
    );
  }
}
