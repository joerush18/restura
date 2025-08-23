import CategoryLists from "@restura/components/dashboard/category/CategoryLists";
import CategoryPageClient from "@restura/components/dashboard/category/CategoryPageClient";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@restura/components/ui/card";
import { Skeleton } from "@restura/components/ui/skeleton";
import { FolderOpen, Plus, Grid3X3, Tag } from "lucide-react";
import prismadb from "@restura/lib/prismadb";
import { ICategory } from "@restura/types";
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

  // Calculate statistics
  const totalCategories = categories.length;
  const activeCategories = categories.length; // All categories are active by default
  const categoriesWithItems = categories.filter(
    (cat) => cat.menues && cat.menues.length > 0
  ).length;
  const emptyCategories = categories.filter(
    (cat) => !cat.menues || cat.menues.length === 0
  ).length;

  return (
    <div className="space-y-8">
      {/* Modern Header with Info */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-2 bg-gradient-to-r from-purple-500 to-violet-500 text-white px-4 py-2 rounded-full text-sm font-medium">
            <FolderOpen className="h-4 w-4" />
            Category Management
          </div>
        </div>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Menu Categories</h1>
          <p className="text-gray-600 mt-2">
            Organize your menu items into categories for better customer
            experience. Create, edit, and manage categories to structure your
            restaurant&apos;s menu effectively.
          </p>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="flex items-center gap-4 p-6 bg-gradient-to-br from-green-50 to-emerald-50 border-0 shadow-md hover:shadow-lg transition-all duration-200">
          <div className="flex items-center justify-center h-12 w-12 rounded-xl bg-gradient-to-br from-green-400 to-emerald-500 shadow-md">
            <FolderOpen className="h-6 w-6 text-white" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-green-700 mb-1">
              Total Categories
            </p>
            <p className="text-2xl font-bold text-green-900 leading-none">
              {totalCategories}
            </p>
            <p className="text-xs text-green-600 mt-1">All categories</p>
          </div>
        </Card>

        <Card className="flex items-center gap-4 p-6 bg-gradient-to-br from-blue-50 to-indigo-50 border-0 shadow-md hover:shadow-lg transition-all duration-200">
          <div className="flex items-center justify-center h-12 w-12 rounded-xl bg-gradient-to-br from-blue-400 to-indigo-500 shadow-md">
            <Grid3X3 className="h-6 w-6 text-white" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-blue-700 mb-1">
              Active Categories
            </p>
            <p className="text-2xl font-bold text-blue-900 leading-none">
              {activeCategories}
            </p>
            <p className="text-xs text-blue-600 mt-1">Currently active</p>
          </div>
        </Card>

        <Card className="flex items-center gap-4 p-6 bg-gradient-to-br from-orange-50 to-red-50 border-0 shadow-md hover:shadow-lg transition-all duration-200">
          <div className="flex items-center justify-center h-12 w-12 rounded-xl bg-gradient-to-br from-orange-400 to-red-400 shadow-md">
            <Tag className="h-6 w-6 text-white" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-orange-700 mb-1">
              Categories with Items
            </p>
            <p className="text-2xl font-bold text-orange-900 leading-none">
              {categoriesWithItems}
            </p>
            <p className="text-xs text-orange-600 mt-1">Have menu items</p>
          </div>
        </Card>

        <Card className="flex items-center gap-4 p-6 bg-gradient-to-br from-purple-50 to-violet-50 border-0 shadow-md hover:shadow-lg transition-all duration-200">
          <div className="flex items-center justify-center h-12 w-12 rounded-xl bg-gradient-to-br from-purple-400 to-violet-500 shadow-md">
            <Plus className="h-6 w-6 text-white" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-purple-700 mb-1">
              Empty Categories
            </p>
            <p className="text-2xl font-bold text-purple-900 leading-none">
              {emptyCategories}
            </p>
            <p className="text-xs text-purple-600 mt-1">Need menu items</p>
          </div>
        </Card>
      </div>

      {/* Categories Content */}
      <div>
        <CategoryPageClient />
        <CategoryLists categories={categories} />
      </div>
    </div>
  );
};

export default CategoriesPage;
