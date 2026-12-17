"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useUser } from "@clerk/nextjs";
import { ArrowRight, Bike, Plus, ShoppingBag, UtensilsCrossed } from "lucide-react";

import { getTimeOfDay, getToday } from "@restura/lib/utils/time";
import { DChart } from "@restura/components/dashboard/home/Charts/DonutChart";
import { LChart } from "@restura/components/dashboard/home/Charts/LineChart";
import { AnalyticsTiles } from "@restura/components/dashboard/home/AnalyticsTiles";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@restura/components/ui/card";
import { Button } from "@restura/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@restura/components/ui/table";
import StatusBadge from "@restura/components/custom/StatusBadge";
import { getDashboardOrders } from "@restura/actions/live/action";
import { useLiveFeed } from "@restura/components/dashboard/live/LiveFeedProvider";
import useBusiness from "@restura/hooks/useBusiness";
import { IOrder } from "@restura/types";
import { Skeleton } from "@restura/components/ui/skeleton";

const money = (v: number) =>
  `$${v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const ORDER_TYPES = [
  { key: "DINE_IN", label: "Dine-in", icon: UtensilsCrossed, bar: "bg-chart-1" },
  { key: "TAKEAWAY", label: "Takeaway", icon: ShoppingBag, bar: "bg-chart-2" },
  { key: "DELIVERY", label: "Delivery", icon: Bike, bar: "bg-chart-3" },
] as const;

const Home = () => {
  const { user } = useUser();
  const { businessId } = useBusiness();
  const [orders, setOrders] = useState<IOrder[]>([]);
  const [loading, setLoading] = useState(true);

  const { ordersVersion } = useLiveFeed();

  // Load once, then again whenever the live feed sees an order created or changed.
  useEffect(() => {
    if (!businessId) return;
    let cancelled = false;
    getDashboardOrders(businessId)
      .then((fetched) => {
        if (!cancelled) setOrders(fetched as unknown as IOrder[]); // the home view reads a subset of each order
      })
      .catch((error) => console.error("Failed to fetch orders:", error))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [businessId, ordersVersion]);

  const stats = useMemo(() => {
    const today = new Date().toDateString();
    const todays = orders.filter(
      (o) => new Date(o.createdAt).toDateString() === today,
    );
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5, 1);
    sixMonthsAgo.setHours(0, 0, 0, 0);
    return {
      pending: orders.filter((o) => o.status === "PENDING").length,
      totalRevenue: orders.reduce((t, o) => t + o.total, 0),
      todayRevenue: todays.reduce((t, o) => t + o.total, 0),
      todayOrders: todays.length,
      sixMonthRevenue: orders
        .filter((o) => new Date(o.createdAt) >= sixMonthsAgo)
        .reduce((t, o) => t + o.total, 0),
      byType: ORDER_TYPES.map((t) => ({
        ...t,
        count: orders.filter((o) => o.orderType === t.key).length,
      })),
    };
  }, [orders]);

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-muted-foreground">{getToday()}</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground md:text-3xl">
            Good {getTimeOfDay().toLowerCase()}
            {user?.firstName ? `, ${user.firstName}` : ""}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Here&apos;s what&apos;s happening at your restaurant.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <Link href={`/${businessId}/orders`}>View orders</Link>
          </Button>
          <Button asChild>
            <Link href={`/${businessId}/create_menu`}>
              <Plus aria-hidden />
              Add menu item
            </Link>
          </Button>
        </div>
      </div>

      <AnalyticsTiles
        totalRevenue={stats.totalRevenue}
        totalOrders={orders.length}
        pendingOrders={stats.pending}
        todayRevenue={stats.todayRevenue}
        todayOrders={stats.todayOrders}
        loading={loading}
      />

      {/* Charts */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader className="flex-row items-start justify-between space-y-0 pb-2">
            <div className="space-y-1.5">
              <CardTitle>Revenue</CardTitle>
              <CardDescription>Monthly revenue, last 6 months</CardDescription>
            </div>
            <div className="text-right">
              {loading ? (
                <Skeleton className="ml-auto h-8 w-24" />
              ) : (
                <p className="text-2xl font-bold tabular-nums text-foreground">
                  {money(stats.sixMonthRevenue)}
                </p>
              )}
              <p className="text-xs text-muted-foreground">6-month total</p>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              {loading ? <Skeleton className="h-full w-full rounded-2xl" /> : <LChart orders={orders} />}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-4">
            <CardTitle>Top dishes</CardTitle>
            <CardDescription>Share of revenue by dish</CardDescription>
          </CardHeader>
          <CardContent className="h-[calc(100%-5.5rem)] min-h-[300px]">
            {loading ? (
              <div className="flex h-full flex-col items-center justify-center gap-6">
                <Skeleton className="h-44 w-44" />
                <Skeleton className="h-4 w-32" />
              </div>
            ) : (
              <DChart orders={orders} />
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent orders + order types */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="overflow-hidden xl:col-span-2">
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div className="space-y-1.5">
              <CardTitle>Recent orders</CardTitle>
              <CardDescription>The latest 6 orders</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link href={`/${businessId}/orders`}>
                See all <ArrowRight aria-hidden />
              </Link>
            </Button>
          </CardHeader>
          {orders.length === 0 && !loading ? (
            <CardContent>
              <div className="rounded-xl border border-dashed border-border py-10 text-center">
                <p className="text-sm font-medium">No orders yet</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Share your public page to start taking orders.
                </p>
              </div>
            </CardContent>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-6">Order</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead className="hidden md:table-cell">Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="pr-6 text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading &&
                  orders.length === 0 &&
                  ["a", "b", "c", "d", "e", "f"].map((k) => (
                    <TableRow key={k} aria-hidden>
                      <TableCell className="pl-6">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="mt-2 h-3 w-16" />
                      </TableCell>
                      <TableCell>
                        <Skeleton className="h-4 w-28" />
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        <Skeleton className="h-4 w-16" />
                      </TableCell>
                      <TableCell>
                        <Skeleton className="h-6 w-20" />
                      </TableCell>
                      <TableCell className="pr-6">
                        <Skeleton className="ml-auto h-4 w-14" />
                      </TableCell>
                    </TableRow>
                  ))}
                {orders.slice(0, 6).map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className="pl-6 font-semibold">
                      #{order.orderNumber}
                      <span className="block text-xs font-normal text-muted-foreground">
                        {new Date(order.createdAt).toLocaleString("en-US", {
                          month: "short",
                          day: "numeric",
                          hour: "numeric",
                          minute: "2-digit",
                        })}
                      </span>
                    </TableCell>
                    <TableCell className="max-w-[180px] truncate">
                      {order.customerName}
                    </TableCell>
                    <TableCell className="hidden text-muted-foreground md:table-cell">
                      {ORDER_TYPES.find((t) => t.key === order.orderType)?.label ??
                        order.orderType}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={order.status} />
                    </TableCell>
                    <TableCell className="pr-6 text-right font-semibold tabular-nums">
                      {money(order.total)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Order types</CardTitle>
            <CardDescription>How customers order from you</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {stats.byType.map((t) => {
              const pct = orders.length ? Math.round((t.count / orders.length) * 100) : 0;
              const Icon = t.icon;
              return (
                <div key={t.key}>
                  <div className="mb-2 flex items-center gap-3 text-sm">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                      <Icon className="h-4 w-4" aria-hidden />
                    </span>
                    <span className="flex-1 font-medium">{t.label}</span>
                    {loading ? (
                      <Skeleton className="h-4 w-16" />
                    ) : (
                      <>
                        <span className="font-semibold tabular-nums">{t.count}</span>
                        <span className="w-10 text-right tabular-nums text-muted-foreground">
                          {pct}%
                        </span>
                      </>
                    )}
                  </div>
                  <div
                    className="h-2 overflow-hidden rounded-full bg-muted"
                    role="progressbar"
                    aria-label={`${t.label} share`}
                    aria-valuenow={pct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div
                      className={`h-full rounded-full ${t.bar} transition-[width] duration-500`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Home;
