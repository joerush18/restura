import prismadb from "@restura/lib/prismadb";
import CategoryLists from "@restura/components/dashboard/category/CategoryLists";
import { requireAccess } from "@restura/lib/auth/access";
import CategoryPageClient from "@restura/components/dashboard/category/CategoryPageClient";
import {
  Card,
} from "@restura/components/ui/card";
import { FolderOpen, Plus, Grid3X3, Tag } from "lucide-react";
import { getCategoriesByBusiness } from "@restura/services/category.service";
import { ICategory } from "@restura/types";
import React from "react";

const CategoriesPage = async ({
  params,
}: {
  params: {
    restaurantId: string;
  };
}) => {
  await requireAccess(params.restaurantId, "menu.manage");
  const categories: ICategory[] = await getCategoriesByBusiness(params.restaurantId) as ICategory[];
  // Only ids are needed to count; the list itself doesn't load dishes.
  const used = await prismadb.category.findMany({ where: { businessId: params.restaurantId, menues: { some: {} } }, select: { id: true } });

  // Calculate statistics
  const totalCategories = categories.length;
  const activeCategories = categories.length; // All categories are active by default
  const categoriesWithItems = used.length;
  const emptyCategories = totalCategories - categoriesWithItems;

  return (
    <div className="space-y-8">
      {/* Modern Header with Info */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
            <FolderOpen className="h-4 w-4" />
            Category Management
          </div>
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">Menu Categories</h1>
          <p className="text-muted-foreground mt-2">
            Organize your menu items into categories for better customer
            experience. Create, edit, and manage categories to structure your
            restaurant&apos;s menu effectively.
          </p>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="flex items-center gap-4 p-5 transition-shadow hover:shadow-elevated">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
            <FolderOpen className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <p className="mb-1 text-sm font-medium text-muted-foreground">
              Total Categories
            </p>
            <p className="text-2xl font-bold leading-none tracking-tight tabular-nums text-foreground">
              {totalCategories}
            </p>
            <p className="text-xs text-muted-foreground mt-1">All categories</p>
          </div>
        </Card>

        <Card className="flex items-center gap-4 p-5 transition-shadow hover:shadow-elevated">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-chart-3/10 text-chart-3">
            <Grid3X3 className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <p className="mb-1 text-sm font-medium text-muted-foreground">
              Active Categories
            </p>
            <p className="text-2xl font-bold leading-none tracking-tight tabular-nums text-foreground">
              {activeCategories}
            </p>
            <p className="text-xs text-muted-foreground mt-1">Currently active</p>
          </div>
        </Card>

        <Card className="flex items-center gap-4 p-5 transition-shadow hover:shadow-elevated">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-chart-4/10 text-chart-4">
            <Tag className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <p className="mb-1 text-sm font-medium text-muted-foreground">
              Categories with Items
            </p>
            <p className="text-2xl font-bold leading-none tracking-tight tabular-nums text-foreground">
              {categoriesWithItems}
            </p>
            <p className="text-xs text-muted-foreground mt-1">Have menu items</p>
          </div>
        </Card>

        <Card className="flex items-center gap-4 p-5 transition-shadow hover:shadow-elevated">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
            <Plus className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <p className="mb-1 text-sm font-medium text-muted-foreground">
              Empty Categories
            </p>
            <p className="text-2xl font-bold leading-none tracking-tight tabular-nums text-foreground">
              {emptyCategories}
            </p>
            <p className="text-xs text-muted-foreground mt-1">Need menu items</p>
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
