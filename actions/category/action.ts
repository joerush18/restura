"use server";

import { CategoryValue } from "@restura/lib/schema/categorySchema";
import * as categoryService from "@restura/services/category.service";

export async function createCategory(data: CategoryValue) {
  try {
    return await categoryService.createCategory(data);
  } catch (e) {
    throw new Error(`[ERROR_CATEGORY] : ${(e as Error).message}`);
  }
}

export async function deleteCategory(categoryId: string) {
  try {
    return await categoryService.deleteCategory(categoryId);
  } catch (e) {
    throw new Error(`[ERROR_CATEGORY] : ${(e as Error).message}`);
  }
}
