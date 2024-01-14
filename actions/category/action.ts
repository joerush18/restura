"use server";

import prismadb from "@restura/lib/prismadb";
import { CategoryValue } from "@restura/lib/schema/categorySchema";

export async function createCategory(data: CategoryValue) {
  try {
    const category = await prismadb.category.create({
      data: {
        ...data,
      },
    });
    return category;
  } catch (e) {
    throw new Error(
      `[ERROR_CATEGORY] : ${(e as Error).message.split(":")[1]} on ${
        (e as Error).cause
      }`
    );
  }
}

export async function deleteCategory(categoryId: string) {
  try {
    const category = await prismadb.category.delete({
      where: {
        id: categoryId,
      },
    });
    return category;
  } catch (e) {
    throw new Error(
      `[ERROR_CATEGORY] : ${(e as Error).message.split(":")[1]} on ${
        (e as Error).cause
      }`
    );
  }
}
