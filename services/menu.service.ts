import type { DishInput } from "@restura/lib/menu/dish";
import prismadb from "@restura/lib/prismadb";
import { logError } from "@restura/lib/utils/error-handler";

/** categoryIds must already belong to the dish's restaurant (the action checks). */
export async function createMenu(businessId: string, dish: DishInput, slug: string, categoryIds: string[]) {
  return prismadb.menu.create({
    data: { ...dish, slug, businessId, categories: { connect: categoryIds.map((id) => ({ id })) } },
  });
}

/** Replaces the dish's categories with exactly the ones given, so unticking one removes it. */
export async function updateMenu(id: string, dish: DishInput, slug: string, categoryIds: string[]) {
  return prismadb.menu.update({
    where: { id },
    data: { ...dish, slug, categories: { set: categoryIds.map((catId) => ({ id: catId })) } },
  });
}

export async function deleteMenu(id: string) {
  return prismadb.menu.delete({ where: { id } });
}

export async function getMenusByBusiness(businessId: string) {
  return prismadb.menu.findMany({
    where: { businessId },
    include: { categories: true },
  });
}

export async function getMenuById(id: string) {
  return prismadb.menu.findUnique({
    where: { id },
    include: { categories: true },
  });
}

export async function getMostOrderedDishes(restaurantId: string) {
  try {
    const completedOrders = await prismadb.order.findMany({
      where: {
        businessId: restaurantId,
        status: { in: ["DELIVERED", "CONFIRMED"] },
      },
      select: { id: true },
    });

    const orderIds = completedOrders.map((o) => o.id);
    if (orderIds.length === 0) return [];

    const orderItems = await prismadb.orderItem.groupBy({
      by: ["menuId"],
      where: { orderId: { in: orderIds } },
      _sum: { quantity: true },
      orderBy: { _sum: { quantity: "desc" } },
      take: 6,
    });

    const menuItems = await prismadb.menu.findMany({
      where: { id: { in: orderItems.map((item) => item.menuId) } },
      include: { categories: true },
    });

    return orderItems
      .map((ordered) => {
        const menuItem = menuItems.find((m) => m.id === ordered.menuId);
        if (!menuItem) return null;
        return { ...menuItem, orderCount: ordered._sum.quantity || 0 };
      })
      .filter((item) => item !== null);
  } catch (error) {
    logError(error, "getMostOrderedDishes");
    return [];
  }
}
