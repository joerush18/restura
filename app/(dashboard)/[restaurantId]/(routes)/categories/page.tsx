import CategoryLists from "@restura/components/dashboard/category/CategoryLists";
import CategoryPageClient from "@restura/components/dashboard/category/CategoryPageClient";
import prismadb from "@restura/lib/prismadb";
import { ICategory } from "@restura/types/type";
import React from "react";

const CategoriesPage = async ({
  params,
}: {
  params: {
    restaurantId: string;
  };
}) => {
  const categories: ICategory[] = await prismadb.category.findMany({
    where: {
      businessId: params.restaurantId,
    },
  });
  return (
    <div>
      <CategoryPageClient />
      <CategoryLists categories={categories} />
    </div>
  );
};

export default CategoriesPage;
