"use server";

import prismadb from "@restura/lib/prismadb";
import { allowed } from "@restura/lib/auth/access";
import { CategoryValue } from "@restura/lib/schema/categorySchema";
import * as categoryService from "@restura/services/category.service";

export async function createCategory(data: CategoryValue) {
  if (!data?.businessId || !(await allowed(data.businessId, "menu.manage"))) throw new Error("[ERROR_CATEGORY] : Not allowed");
  const { title, description, slug, businessId } = data;
  try {
    return await categoryService.createCategory({ title, description, slug, businessId });
  } catch (e) {
    throw new Error(`[ERROR_CATEGORY] : ${(e as Error).message}`);
  }
}

export async function deleteCategory(categoryId: string) {
  const category = await prismadb.category.findUnique({ where: { id: categoryId }, select: { businessId: true } });
  if (!category || !(await allowed(category.businessId, "menu.manage"))) throw new Error("[ERROR_CATEGORY] : Not allowed");
  try {
    return await categoryService.deleteCategory(categoryId);
  } catch (e) {
    throw new Error(`[ERROR_CATEGORY] : ${(e as Error).message}`);
  }
}
