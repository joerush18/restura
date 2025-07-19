"use server";

import prismadb from "@restura/lib/prismadb";
import { OrderStatus } from "@prisma/client";

export interface CreateOrderData {
  businessId: string;
  orderType: "DINE_IN" | "TAKEAWAY" | "DELIVERY";
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryAddress?: string;
  deliveryInstructions?: string;
  items: Array<{
    menuId: string;
    quantity: number;
    price: number;
  }>;
}

export async function createOrder(data: CreateOrderData) {
  try {
    // Calculate subtotal
    const subtotal = data.items.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );

    // Calculate delivery charge
    let deliveryCharge = 0;
    if (data.orderType === "DELIVERY") {
      // Standard delivery charge: $10 for orders up to 10km
      deliveryCharge = 10;
    }

    // Calculate total
    const total = subtotal + deliveryCharge;

    // Generate order number (you can customize this format)
    const orderNumber = `ORD-${Date.now()}-${Math.random()
      .toString(36)
      .substr(2, 9)
      .toUpperCase()}`;

    // Create order with items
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
        orderItems: {
          create: data.items.map((item) => ({
            quantity: item.quantity,
            price: item.price,
            total: item.price * item.quantity,
            menuId: item.menuId,
          })),
        },
      },
      include: {
        orderItems: {
          include: {
            menu: true,
          },
        },
      },
    });

    return order;
  } catch (error) {
    throw new Error(`Failed to create order: ${(error as Error).message}`);
  }
}

export async function getOrdersByBusiness(businessId: string) {
  try {
    const orders = await prismadb.order.findMany({
      where: {
        businessId,
      },
      include: {
        orderItems: {
          include: {
            menu: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return orders;
  } catch (error) {
    throw new Error(`Failed to fetch orders: ${(error as Error).message}`);
  }
}

export async function updateOrderStatus(orderId: string, status: OrderStatus) {
  try {
    const order = await prismadb.order.update({
      where: {
        id: orderId,
      },
      data: {
        status,
      },
    });

    return order;
  } catch (error) {
    throw new Error(
      `Failed to update order status: ${(error as Error).message}`
    );
  }
}

export async function getOrderById(orderId: string) {
  try {
    const order = await prismadb.order.findUnique({
      where: {
        id: orderId,
      },
      include: {
        orderItems: {
          include: {
            menu: true,
          },
        },
        business: true,
      },
    });

    return order;
  } catch (error) {
    throw new Error(`Failed to fetch order: ${(error as Error).message}`);
  }
}
