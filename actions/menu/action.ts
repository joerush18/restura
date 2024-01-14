"use server";

import prismadb from "@restura/lib/prismadb";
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
