import MenuLists from "@restura/components/dashboard/menu/MenuLists";
import MenuPageClient from "@restura/components/dashboard/menu/MenuPageClient";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@restura/components/ui/card";
import { Skeleton } from "@restura/components/ui/skeleton";
import {
  Utensils,
  Plus,
  CheckCircle,
  AlertCircle,
  DollarSign,
} from "lucide-react";
import prismadb from "@restura/lib/prismadb";
import { IMenu } from "@restura/types/type";
import React from "react";

const MenuesPage = async ({
  params,
}: {
  params: {
    restaurantId: string;
  };
}) => {
  const menues: IMenu[] = await prismadb.menu.findMany({
    where: {
      businessId: params.restaurantId,
    },
    include: {
      categories: true,
    },
  });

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
          <div className="inline-flex items-center gap-2 bg-gradient-to-r from-yellow-500 to-orange-500 text-white px-4 py-2 rounded-full text-sm font-medium">
            <Utensils className="h-4 w-4" />
            Menu Management
          </div>
        </div>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Restaurant Menu</h1>
          <p className="text-gray-600 mt-2">
            Create and manage your restaurant's menu items. Add new dishes,
            update prices, manage availability, and organize items by categories
            for better customer experience.
          </p>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="flex items-center gap-4 p-6 bg-gradient-to-br from-green-50 to-emerald-50 border-0 shadow-md hover:shadow-lg transition-all duration-200">
          <div className="flex items-center justify-center h-12 w-12 rounded-xl bg-gradient-to-br from-green-400 to-emerald-500 shadow-md">
            <Utensils className="h-6 w-6 text-white" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-green-700 mb-1">
              Total Menu Items
            </p>
            <p className="text-2xl font-bold text-green-900 leading-none">
              {totalMenus}
            </p>
            <p className="text-xs text-green-600 mt-1">All menu items</p>
          </div>
        </Card>

        <Card className="flex items-center gap-4 p-6 bg-gradient-to-br from-blue-50 to-indigo-50 border-0 shadow-md hover:shadow-lg transition-all duration-200">
          <div className="flex items-center justify-center h-12 w-12 rounded-xl bg-gradient-to-br from-blue-400 to-indigo-500 shadow-md">
            <CheckCircle className="h-6 w-6 text-white" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-blue-700 mb-1">
              Available Items
            </p>
            <p className="text-2xl font-bold text-blue-900 leading-none">
              {availableMenus}
            </p>
            <p className="text-xs text-blue-600 mt-1">Currently available</p>
          </div>
        </Card>

        <Card className="flex items-center gap-4 p-6 bg-gradient-to-br from-orange-50 to-red-50 border-0 shadow-md hover:shadow-lg transition-all duration-200">
          <div className="flex items-center justify-center h-12 w-12 rounded-xl bg-gradient-to-br from-orange-400 to-red-400 shadow-md">
            <AlertCircle className="h-6 w-6 text-white" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-orange-700 mb-1">
              Unavailable Items
            </p>
            <p className="text-2xl font-bold text-orange-900 leading-none">
              {unavailableMenus}
            </p>
            <p className="text-xs text-orange-600 mt-1">
              Temporarily unavailable
            </p>
          </div>
        </Card>

        <Card className="flex items-center gap-4 p-6 bg-gradient-to-br from-purple-50 to-violet-50 border-0 shadow-md hover:shadow-lg transition-all duration-200">
          <div className="flex items-center justify-center h-12 w-12 rounded-xl bg-gradient-to-br from-purple-400 to-violet-500 shadow-md">
            <DollarSign className="h-6 w-6 text-white" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-purple-700 mb-1">
              Average Price
            </p>
            <p className="text-2xl font-bold text-purple-900 leading-none">
              ${averagePrice}
            </p>
            <p className="text-xs text-purple-600 mt-1">Per menu item</p>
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
