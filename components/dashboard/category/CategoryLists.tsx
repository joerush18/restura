import React from "react";
import CategoriesTable from "./CategoriesTable";
import { ICategory } from "@restura/types/type";
import { Card } from "@restura/components/ui/card";

const CategoryLists = ({ categories }: { categories: ICategory[] }) => {
  return (
    <Card className="mt-4 p-4">
      <CategoriesTable categories={categories} />
    </Card>
  );
};

export default CategoryLists;
