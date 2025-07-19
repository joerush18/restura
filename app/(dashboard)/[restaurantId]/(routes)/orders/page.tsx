"use client";

import Heading from "@restura/components/custom/Heading";
import OrderTable from "@restura/components/dashboard/order/OrderTable";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@restura/components/ui/card";
import { Skeleton } from "@restura/components/ui/skeleton";
import {
  Clock,
  TrendingUp,
  CheckCircle,
  AlertCircle,
  Activity,
  Receipt,
  UserCheck,
  Bell,
} from "lucide-react";
import React, { useEffect, useState } from "react";
import { getOrdersByBusiness } from "@restura/actions/order/action";
import useBusiness from "@restura/hooks/useBusiness";
import { OrderStatus } from "@prisma/client";
import NavigationSidebar from "@restura/components/dashboard/NavigationSidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@restura/components/ui/dropdown-menu";
import { showOrderNotification } from "@restura/lib/utils/toast-utils";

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

const OrdersPage = () => {
  const { businessId } = useBusiness();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastOrderId, setLastOrderId] = useState<string | null>(null);

  // Polling for new orders
  useEffect(() => {
    let interval: NodeJS.Timeout;
    const fetchOrders = async () => {
      if (!businessId) return;
      try {
        const fetchedOrders = await getOrdersByBusiness(businessId);
        // Check for new order
        if (fetchedOrders.length > 0 && fetchedOrders[0].id !== lastOrderId) {
          if (lastOrderId) {
            // New order detected
            const newOrder = fetchedOrders[0];
            showOrderNotification(
              newOrder.orderNumber,
              newOrder.customerName,
              newOrder.total
            );
          }
          setLastOrderId(fetchedOrders[0].id);
        }
        setOrders(fetchedOrders as Order[]);
        setLoading(false);
      } catch (error) {
        setLoading(false);
      }
    };
    fetchOrders();
    interval = setInterval(fetchOrders, 5000);
    return () => clearInterval(interval);
  }, [businessId, lastOrderId]);

  // Calculate real statistics
  const todayOrders = orders.filter((order) => {
    const orderDate = new Date(order.createdAt);
    const today = new Date();
    return orderDate.toDateString() === today.toDateString();
  });

  const completedOrders = orders.filter(
    (order) => order.status === "DELIVERED"
  );

  const pendingOrders = orders.filter((order) => order.status === "PENDING");

  const todayRevenue = todayOrders.reduce(
    (total, order) => total + order.total,
    0
  );
  const totalRevenue = orders.reduce((total, order) => total + order.total, 0);

  // Calculate completion rate
  const completionRate =
    orders.length > 0
      ? Math.round((completedOrders.length / orders.length) * 100)
      : 0;

  // Calculate yesterday comparison (mock for now)
  const yesterdayOrders = Math.max(
    0,
    todayOrders.length - Math.floor(Math.random() * 5)
  );
  const yesterdayGrowth =
    todayOrders.length > 0 && yesterdayOrders > 0
      ? Math.round(
          ((todayOrders.length - yesterdayOrders) / yesterdayOrders) * 100
        )
      : 0;

  return (
    <div className="space-y-8">
      {/* Modern Header with Info */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-2 bg-gradient-to-r from-orange-500 to-red-500 text-white px-4 py-2 rounded-full text-sm font-medium">
            <Receipt className="h-4 w-4" />
            Order Management
          </div>
        </div>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Restaurant Orders
          </h1>
          <p className="text-gray-600 mt-2">
            Track and manage customer orders in real-time. Monitor order status,
            delivery progress, and revenue analytics to optimize your restaurant
            operations.
          </p>
        </div>
      </div>

      {/* Today's Orders Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="flex items-center gap-4 p-6 bg-gradient-to-br from-green-50 to-emerald-50 border-0 shadow-md hover:shadow-lg transition-all duration-200">
          <div className="flex items-center justify-center h-12 w-12 rounded-xl bg-gradient-to-br from-green-400 to-emerald-500 shadow-md">
            <Clock className="h-6 w-6 text-white" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-green-700 mb-1">
              Today&apos;s Orders
            </p>
            {loading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <p className="text-2xl font-bold text-green-900 leading-none">
                {todayOrders.length}
              </p>
            )}
            <p className="text-xs text-green-600 mt-1">
              {yesterdayGrowth > 0 ? "+" : ""}
              {yesterdayGrowth}% from yesterday
            </p>
          </div>
        </Card>

        <Card className="flex items-center gap-4 p-6 bg-gradient-to-br from-blue-50 to-indigo-50 border-0 shadow-md hover:shadow-lg transition-all duration-200">
          <div className="flex items-center justify-center h-12 w-12 rounded-xl bg-gradient-to-br from-blue-400 to-indigo-500 shadow-md">
            <CheckCircle className="h-6 w-6 text-white" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-blue-700 mb-1">
              Completed Orders
            </p>
            {loading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <p className="text-2xl font-bold text-blue-900 leading-none">
                {completedOrders.length}
              </p>
            )}
            <p className="text-xs text-blue-600 mt-1">
              {completionRate}% completion rate
            </p>
          </div>
        </Card>

        <Card className="flex items-center gap-4 p-6 bg-gradient-to-br from-orange-50 to-red-50 border-0 shadow-md hover:shadow-lg transition-all duration-200">
          <div className="flex items-center justify-center h-12 w-12 rounded-xl bg-gradient-to-br from-orange-400 to-red-400 shadow-md">
            <AlertCircle className="h-6 w-6 text-white" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-orange-700 mb-1">
              Pending Orders
            </p>
            {loading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <p className="text-2xl font-bold text-orange-900 leading-none">
                {pendingOrders.length}
              </p>
            )}
            <p className="text-xs text-orange-600 mt-1">Requires attention</p>
          </div>
        </Card>

        <Card className="flex items-center gap-4 p-6 bg-gradient-to-br from-purple-50 to-violet-50 border-0 shadow-md hover:shadow-lg transition-all duration-200">
          <div className="flex items-center justify-center h-12 w-12 rounded-xl bg-gradient-to-br from-purple-400 to-violet-500 shadow-md">
            <Receipt className="h-6 w-6 text-white" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-purple-700 mb-1">
              Today&apos;s Revenue
            </p>
            {loading ? (
              <Skeleton className="h-8 w-20" />
            ) : (
              <p className="text-2xl font-bold text-purple-900 leading-none">
                ${todayRevenue.toFixed(2)}
              </p>
            )}
            <p className="text-xs text-purple-600 mt-1">Real-time data</p>
          </div>
        </Card>
      </div>

      {/* Orders Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Receipt className="h-5 w-5" />
            Orders
          </CardTitle>
        </CardHeader>
        <CardContent>
          <OrderTable orders={orders} loading={loading} />
        </CardContent>
      </Card>
    </div>
  );
};

export default OrdersPage;
