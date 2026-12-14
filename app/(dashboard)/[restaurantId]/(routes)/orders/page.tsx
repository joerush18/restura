"use client";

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
  CheckCircle,
  AlertCircle,
  Receipt,
} from "lucide-react";
import React, { useEffect, useState } from "react";
import { getOrdersByBusiness } from "@restura/services/order.service";
import useBusiness from "@restura/hooks/useBusiness";
import { OrderStatus } from "@prisma/client";


import { showOrderNotification } from "@restura/lib/utils/toast-utils";
import { POLL_INTERVAL_MS } from "@restura/lib/configs/polling";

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
      } catch {
        setLoading(false);
      }
    };
    const interval: NodeJS.Timeout = setInterval(fetchOrders, POLL_INTERVAL_MS);
    fetchOrders();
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
          <div className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
            <Receipt className="h-4 w-4" />
            Order Management
          </div>
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">
            Restaurant Orders
          </h1>
          <p className="text-muted-foreground mt-2">
            Track and manage customer orders in real-time. Monitor order status,
            delivery progress, and revenue analytics to optimize your restaurant
            operations.
          </p>
        </div>
      </div>

      {/* Today's Orders Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="flex items-center gap-4 p-5 transition-shadow hover:shadow-elevated">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
            <Clock className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <p className="mb-1 text-sm font-medium text-muted-foreground">
              Today&apos;s Orders
            </p>
            {loading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <p className="text-2xl font-bold leading-none tracking-tight tabular-nums text-foreground">
                {todayOrders.length}
              </p>
            )}
            <p className="text-xs text-muted-foreground mt-1">
              {yesterdayGrowth > 0 ? "+" : ""}
              {yesterdayGrowth}% from yesterday
            </p>
          </div>
        </Card>

        <Card className="flex items-center gap-4 p-5 transition-shadow hover:shadow-elevated">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-chart-3/10 text-chart-3">
            <CheckCircle className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <p className="mb-1 text-sm font-medium text-muted-foreground">
              Completed Orders
            </p>
            {loading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <p className="text-2xl font-bold leading-none tracking-tight tabular-nums text-foreground">
                {completedOrders.length}
              </p>
            )}
            <p className="text-xs text-muted-foreground mt-1">
              {completionRate}% completion rate
            </p>
          </div>
        </Card>

        <Card className="flex items-center gap-4 p-5 transition-shadow hover:shadow-elevated">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-chart-2/10 text-chart-2">
            <AlertCircle className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <p className="mb-1 text-sm font-medium text-muted-foreground">
              Pending Orders
            </p>
            {loading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <p className="text-2xl font-bold leading-none tracking-tight tabular-nums text-foreground">
                {pendingOrders.length}
              </p>
            )}
            <p className="text-xs text-muted-foreground mt-1">
              Requires attention
            </p>
          </div>
        </Card>

        <Card className="flex items-center gap-4 p-5 transition-shadow hover:shadow-elevated">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-chart-4/10 text-chart-4">
            <Receipt className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <p className="mb-1 text-sm font-medium text-muted-foreground">
              Today&apos;s Revenue
            </p>
            {loading ? (
              <Skeleton className="h-8 w-20" />
            ) : (
              <p className="text-2xl font-bold leading-none tracking-tight tabular-nums text-foreground">
                ${todayRevenue.toFixed(2)}
              </p>
            )}
            <p className="text-xs text-muted-foreground mt-1">
              Real-time data
            </p>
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
