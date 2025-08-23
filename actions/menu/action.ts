"use server";

import prismadb from "@restura/lib/prismadb";
import { logError } from "@restura/lib/utils/error-handler";
import { IMenuValue } from "@restura/lib/schema/MenuSchema";

export async function createMenu(data: IMenuValue) {
  const { categories, ...rest } = data;
  try {
    const menu = await prismadb.menu.create({
      // @ts-ignore
      data: {
        ...rest,
        categories: {
          connect: categories?.map((category) => ({ id: category })),
        },
      },
    });
    return menu;
  } catch (e) {
    throw new Error(
      `[ERROR_MENU] : ${(e as Error).message.split(":")[1]} on ${
        (e as Error).cause
      }`
    );
  }
}

export async function deleteMenu(menuId: string) {
  try {
    const menu = await prismadb.menu.delete({
      where: {
        id: menuId,
      },
    });
    return menu;
  } catch (e) {
    throw new Error(
      `[ERROR_MENU] : ${(e as Error).message.split(":")[1]} on ${
        (e as Error).cause
      }`
    );
  }
}

export async function updateMenu(menuId: string, updates: IMenuValue) {
  try {
    const menu = await prismadb.menu.update({
      where: {
        id: menuId,
      },
      // @ts-ignore
      data: {
        ...updates,
        categories: {
          connect: updates.categories?.map((category) => ({ id: category })),
        },
      },
    });
    return menu;
  } catch (e) {
    throw new Error(
      `[ERROR_MENU] : ${(e as Error).message} on ${(e as Error).cause}`
    );
  }
}

export const getMostOrderedDishes = async (restaurantId: string) => {
  try {
    // Get completed/delivered orders for the restaurant
    const completedOrders = await prismadb.order.findMany({
      where: {
        businessId: restaurantId,
        status: {
          in: ["DELIVERED", "CONFIRMED"], // You may want to include CONFIRMED, READY, etc.
        },
      },
      select: {
        id: true,
      },
    });
    const orderIds = completedOrders.map((order) => order.id);
    if (orderIds.length === 0) return [];

    // Aggregate order items by menuId
    const orderItems = await prismadb.orderItem.groupBy({
      by: ["menuId"],
      where: {
        orderId: {
          in: orderIds,
        },
      },
      _sum: {
        quantity: true,
      },
      orderBy: {
        _sum: {
          quantity: "desc",
        },
      },
      take: 6,
    });

    // Fetch menu details
    const menuItems = await prismadb.menu.findMany({
      where: {
        id: {
          in: orderItems.map((item) => item.menuId),
        },
      },
      include: {
        categories: true,
      },
    });

    // Combine
    const result = orderItems
      .map((ordered) => {
        const menuItem = menuItems.find((item) => item.id === ordered.menuId);
        if (!menuItem) return null;
        return {
          ...menuItem,
          orderCount: ordered._sum.quantity || 0,
        };
      })
      .filter((item) => item !== null);

    return result;
  } catch (error) {
    logError(error, "Error getting most ordered dishes");
    return [];
  }
};
