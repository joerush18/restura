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
  items: Array<{ menuId: string; quantity: number; price: number }>;
}

export async function createOrder(data: CreateOrderData) {
  const subtotal = data.items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const deliveryCharge = data.orderType === "DELIVERY" ? 10 : 0;
  const total = subtotal + deliveryCharge;
  const orderNumber = `ORD-${Date.now()}-${Math.random()
    .toString(36)
    .substr(2, 9)
    .toUpperCase()}`;

  return prismadb.order.create({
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
    include: { orderItems: { include: { menu: true } } },
  });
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
