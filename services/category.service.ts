import prismadb from "@restura/lib/prismadb";
import { CategoryValue } from "@restura/lib/schema/categorySchema";

export async function createCategory(data: CategoryValue) {
  return prismadb.category.create({ data });
}

export async function deleteCategory(id: string) {
  return prismadb.category.delete({ where: { id } });
}

export async function getCategoriesByBusiness(businessId: string) {
  return prismadb.category.findMany({
    where: { businessId },
    orderBy: { title: "asc" },
  });
}
