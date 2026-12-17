import prismadb from "@restura/lib/prismadb";
import { IMenuValue } from "@restura/lib/schema/MenuSchema";
import { logError } from "@restura/lib/utils/error-handler";

export async function createMenu(data: IMenuValue) {
  const { categories, ...rest } = data;
  return prismadb.menu.create({
    // @ts-ignore
    data: {
      ...rest,
      image: rest.image || null, // no photo is null, never "" (an empty link renders as a blank image)
      categories: {
        connect: categories?.map((id) => ({ id })),
      },
    },
  });
}

export async function updateMenu(id: string, data: IMenuValue) {
  const { categories, ...rest } = data;
  return prismadb.menu.update({
    where: { id },
    // @ts-ignore
    data: {
      ...rest,
      ...("image" in rest && { image: rest.image || null }),
      categories: {
        connect: categories?.map((catId) => ({ id: catId })),
      },
    },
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
