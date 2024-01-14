import React from "react";
import CategoriesTable from "./CategoriesTable";
import { ICategory } from "@restura/types/type";

const CategoryLists = ({ categories }: { categories: ICategory[] }) => {
  return (
    <div className="mt-8">
      <CategoriesTable categories={categories} />
    </div>
  );
};

export default CategoryLists;
