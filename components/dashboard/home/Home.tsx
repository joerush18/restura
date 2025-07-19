"use client";

import { useUser } from "@clerk/nextjs";
import { Business } from "@prisma/client";
import Heading from "@restura/components/custom/Heading";
import { getTimeOfDay, getToday } from "@restura/lib/utils/time";
import React, { useEffect, useState } from "react";
import { DChart } from "@restura/components/dashboard/home/Charts/DonutChart";
import { LChart } from "@restura/components/dashboard/home/Charts/LineChart";
import { AnalyticsTiles } from "./AnalyticsTiles";
import OrderTable from "../order/OrderTable";
import { Card } from "@restura/components/ui/card";
import {
  TrendingUp,
  Calendar,
  Clock,
  Sparkles,
  BarChart3,
  PieChart,
  Star,
  Activity,
  Receipt,
  TrendingDown,
  UserCheck,
  Award,
  Sun,
  Coffee,
  Zap,
} from "lucide-react";
import { getOrdersByBusiness } from "@restura/actions/order/action";
import useBusiness from "@restura/hooks/useBusiness";
import { OrderStatus } from "@prisma/client";

interface Order {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  orderType: "DINE_IN" | "TAKEAWAY" | "DELIVERY";
  subtotal: number;
  deliveryCharge: number;
  total: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryAddress?: string;
  deliveryInstructions?: string;
  createdAt: Date;
  orderItems: Array<{
    id: string;
    quantity: number;
    price: number;
    total: number;
    menu: {
      id: string;
      title: string;
      price: string;
    };
  }>;
}

const Home = ({ business }: { business: any }) => {
  const { user } = useUser();
  const { businessId } = useBusiness();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  // Fetch orders from database
  useEffect(() => {
    const fetchOrders = async () => {
      if (!businessId) return;

      try {
        setLoading(true);
        const fetchedOrders = await getOrdersByBusiness(businessId);
        setOrders(fetchedOrders as Order[]);
      } catch (error) {
        console.error("Failed to fetch orders:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, [businessId]);

  // Calculate real statistics
  const pendingOrders = orders.filter(
    (order) => order.status === "PENDING"
  ).length;
  const todayRevenue = orders
    .filter((order) => {
      const orderDate = new Date(order.createdAt);
      const today = new Date();
      return orderDate.toDateString() === today.toDateString();
    })
    .reduce((total, order) => total + order.total, 0);

  // Gather all menu items from business (from categories and menues)
  const menuItems = React.useMemo(() => {
    // From categories
    const fromCategories = (business?.categories || []).flatMap((cat: any) =>
      (cat.menues || []).map((item: any) => ({ ...item, category: cat.title }))
    );
    // From menues (if not already included)
    const fromMenues = (business?.menues || []).filter(
      (item: any) =>
        !fromCategories.some((catItem: any) => catItem.id === item.id)
    );
    return [...fromCategories, ...fromMenues];
  }, [business]);

  // Mock sales count for demo (replace with real sales data if available)
  const menuItemsWithSales = menuItems.map((item: any, idx: number) => ({
    ...item,
    sales: Math.floor(Math.random() * 100) + 20 + idx * 5, // mock sales
  }));
  const topSellingItems = menuItemsWithSales
    .sort((a: any, b: any) => b.sales - a.sales)
    .slice(0, 5);

  // Get greeting icon based on time of day
  const getGreetingIcon = () => {
    const hour = new Date().getHours();
    if (hour < 12) return <Sun className="h-6 w-6 text-yellow-500" />;
    if (hour < 17) return <Coffee className="h-6 w-6 text-orange-500" />;
    return <Zap className="h-6 w-6 text-blue-500" />;
  };

  return (
    <div className="space-y-8 pb-16 min-h-screen">
      {/* Subtle Aesthetic Greeting Section */}
      <div className="bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 rounded-3xl p-8 border border-blue-100 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-3 bg-white rounded-2xl shadow-sm border border-blue-100">
              {getGreetingIcon()}
            </div>
            <h1 className="text-4xl font-extrabold text-gray-900 tracking-tight">
              Good {getTimeOfDay()}, {user?.firstName}!{" "}
              <span className="inline-block animate-bounce">👋</span>
            </h1>
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-600 mt-2 md:mt-0">
            <Calendar className="h-4 w-4 text-blue-500" />
            <span>{getToday()}</span>
            <span className="text-blue-500">•</span>
            <span>Welcome back to your dashboard</span>
          </div>
        </div>
      </div>

      {/* Modern Quick Stats Row */}
      <div className="flex flex-col md:flex-row gap-6 w-full">
        <Card className="flex-1 flex items-center gap-4 p-6 bg-gradient-to-br from-orange-500 via-red-500 to-pink-500 border-0 shadow-lg hover:shadow-xl transition-all duration-300 rounded-xl overflow-hidden relative">
          <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent opacity-50"></div>
          <div className="relative flex items-center justify-center h-12 w-12 rounded-xl bg-white/20 backdrop-blur-sm">
            <Activity className="h-6 w-6 text-white" />
          </div>
          <div className="relative flex-1">
            <p className="text-xs font-semibold text-white/90 mb-1">
              Pending Orders
            </p>
            <p className="text-2xl font-bold text-white leading-none">
              {loading ? "..." : pendingOrders}
            </p>
            <p className="text-xs text-white/80 mt-1">Requires attention</p>
          </div>
        </Card>
        <Card className="flex-1 flex items-center gap-4 p-6 bg-gradient-to-br from-green-500 via-emerald-500 to-teal-500 border-0 shadow-lg hover:shadow-xl transition-all duration-300 rounded-xl overflow-hidden relative">
          <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent opacity-50"></div>
          <div className="relative flex items-center justify-center h-12 w-12 rounded-xl bg-white/20 backdrop-blur-sm">
            <TrendingUp className="h-6 w-6 text-white" />
          </div>
          <div className="relative flex-1">
            <p className="text-xs font-semibold text-white/90 mb-1">
              Today&apos;s Revenue
            </p>
            <p className="text-2xl font-bold text-white leading-none">
              {loading ? "..." : `$${todayRevenue.toFixed(2)}`}
            </p>
            <p className="text-xs text-white/80 mt-1">Real-time data</p>
          </div>
        </Card>
      </div>

      {/* Analytics Tiles */}
      <div className="mt-4">
        <AnalyticsTiles
          totalRevenue={orders.reduce((total, order) => total + order.total, 0)}
          totalOrders={orders.length}
          pendingOrders={pendingOrders}
          todayRevenue={todayRevenue}
        />
      </div>

      {/* Modern Charts Section */}
      <div className="w-full flex flex-col lg:flex-row gap-8">
        {/* Revenue Chart */}
        <div className="flex-1">
          <Card className="p-8 border border-gray-100 shadow-md rounded-2xl bg-white">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-1">
                  Revenue Overview
                </h3>
                <p className="text-xs text-gray-500">Real revenue trends</p>
              </div>
              <div className="p-3 bg-blue-100 rounded-xl">
                <BarChart3 className="h-6 w-6 text-blue-600" />
              </div>
            </div>
            <div className="h-[320px] w-full">
              <LChart orders={orders} />
            </div>
          </Card>
        </div>
        {/* Sales Distribution */}
        <div className="flex-1">
          <Card className="p-8 border border-gray-100 shadow-md rounded-2xl bg-white">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-1">
                  Sales Distribution
                </h3>
                <p className="text-xs text-gray-500">
                  Real category-wise breakdown
                </p>
              </div>
              <div className="p-3 bg-blue-100 rounded-xl">
                <PieChart className="h-6 w-6 text-blue-600" />
              </div>
            </div>
            <div className="h-[320px] w-full">
              <DChart orders={orders} />
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Home;
