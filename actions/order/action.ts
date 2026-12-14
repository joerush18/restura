"use server";

import { OrderStatus } from "@prisma/client";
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
  try {
    return await serviceUpdateOrderStatus(orderId, status);
  } catch (error) {
    throw new Error(
      `Failed to update order status: ${(error as Error).message}`
    );
  }
}
