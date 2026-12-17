import MenuLists from "@restura/components/dashboard/menu/MenuLists";
import { requireAccess } from "@restura/lib/auth/access";
import MenuPageClient from "@restura/components/dashboard/menu/MenuPageClient";
import { Card } from "@restura/components/ui/card";
import { Utensils, CheckCircle, AlertCircle, DollarSign } from "lucide-react";
import { getMenusByBusiness } from "@restura/services/menu.service";
import { IMenu } from "@restura/types";
import React from "react";

const MenuesPage = async ({
  params,
}: {
  params: {
    restaurantId: string;
  };
}) => {
  await requireAccess(params.restaurantId, "menu.manage");
  const menues: IMenu[] = await getMenusByBusiness(params.restaurantId) as IMenu[];

  // Calculate statistics
  const totalMenus = menues.length;
  const availableMenus = menues.filter((menu) => menu.isAvailable).length;
  const unavailableMenus = menues.filter((menu) => !menu.isAvailable).length;
  const averagePrice =
    menues.length > 0
      ? (
          menues.reduce((sum, menu) => sum + parseFloat(menu.price), 0) /
          menues.length
        ).toFixed(2)
      : "0.00";

  return (
    <div className="space-y-8">
      {/* Modern Header with Info */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
            <Utensils className="h-4 w-4" />
            Menu Management
          </div>
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">Restaurant Menu</h1>
          <p className="text-muted-foreground mt-2">
            Create and manage your restaurant&apos;s menu items. Add new dishes,
            update prices, manage availability, and organize items by categories
            for better customer experience.
          </p>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="flex items-center gap-4 p-5 transition-shadow hover:shadow-elevated">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
            <Utensils className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <p className="mb-1 text-sm font-medium text-muted-foreground">
              Total Menu Items
            </p>
            <p className="text-2xl font-bold leading-none tracking-tight tabular-nums text-foreground">
              {totalMenus}
            </p>
            <p className="text-xs text-muted-foreground mt-1">All menu items</p>
          </div>
        </Card>

        <Card className="flex items-center gap-4 p-5 transition-shadow hover:shadow-elevated">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-chart-3/10 text-chart-3">
            <CheckCircle className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <p className="mb-1 text-sm font-medium text-muted-foreground">
              Available Items
            </p>
            <p className="text-2xl font-bold leading-none tracking-tight tabular-nums text-foreground">
              {availableMenus}
            </p>
            <p className="text-xs text-muted-foreground mt-1">Currently available</p>
          </div>
        </Card>

        <Card className="flex items-center gap-4 p-5 transition-shadow hover:shadow-elevated">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
            <AlertCircle className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <p className="mb-1 text-sm font-medium text-muted-foreground">
              Unavailable Items
            </p>
            <p className="text-2xl font-bold leading-none tracking-tight tabular-nums text-foreground">
              {unavailableMenus}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Temporarily unavailable
            </p>
          </div>
        </Card>

        <Card className="flex items-center gap-4 p-5 transition-shadow hover:shadow-elevated">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
            <DollarSign className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <p className="mb-1 text-sm font-medium text-muted-foreground">
              Average Price
            </p>
            <p className="text-2xl font-bold leading-none tracking-tight tabular-nums text-foreground">
              ${averagePrice}
            </p>
            <p className="text-xs text-muted-foreground mt-1">Per menu item</p>
          </div>
        </Card>
      </div>

      {/* Menu Content */}
      <div>
        <MenuPageClient restaurantId={params.restaurantId} />
        <MenuLists menues={menues} />
      </div>
    </div>
  );
};

export default MenuesPage;
