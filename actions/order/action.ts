"use server";

import { OrderStatus } from "@prisma/client";
import prismadb from "@restura/lib/prismadb";
import { isOwner } from "@restura/lib/auth/owner";
import {
  CreateOrderData,
  createOrder as serviceCreateOrder,
  updateOrderStatus as serviceUpdateOrderStatus,
} from "@restura/services/order.service";

export type { CreateOrderData };

export async function createOrder(data: CreateOrderData) {
  try {
    return await serviceCreateOrder(data);
  } catch (error) {
    throw new Error(`Failed to create order: ${(error as Error).message}`);
  }
}

export async function updateOrderStatus(orderId: string, status: OrderStatus) {
  const order = await prismadb.order.findUnique({ where: { id: orderId }, select: { businessId: true } });
  if (!order || !(await isOwner(order.businessId))) throw new Error("Not allowed");
  if (!Object.values(OrderStatus).includes(status)) throw new Error("Invalid status");
  try {
    return await serviceUpdateOrderStatus(orderId, status);
  } catch (error) {
    throw new Error(
      `Failed to update order status: ${(error as Error).message}`
    );
  }
}
