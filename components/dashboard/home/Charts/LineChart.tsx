"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import type { IOrder } from "@restura/types";

interface LChartProps {
  orders: IOrder[];
}

const formatMoney = (value: number) =>
  `$${value.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;

const formatAxis = (value: number) =>
  value >= 1000 ? `$${(value / 1000).toFixed(value >= 10000 ? 0 : 1)}k` : `$${value}`;

/** Revenue per month for the last 6 months. One series, one axis. */
export function buildMonthlyRevenue(orders: IOrder[]) {
  const now = new Date();
  return Array.from({ length: 6 }, (_, i) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
    const monthOrders = orders.filter((order) => {
      const d = new Date(order.createdAt);
      return (
        d.getMonth() === date.getMonth() &&
        d.getFullYear() === date.getFullYear()
      );
    });
    return {
      month: date.toLocaleDateString("en-US", { month: "short" }),
      revenue: monthOrders.reduce((sum, order) => sum + order.total, 0),
      orders: monthOrders.length,
    };
  });
}

const RevenueTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  const point = payload[0].payload;
  return (
    <div className="rounded-lg border border-border bg-popover px-3 py-2 text-sm shadow-elevated">
      <p className="font-semibold text-foreground">{label}</p>
      <p className="mt-1 flex items-center gap-2 text-muted-foreground">
        <span className="h-2 w-2 rounded-full bg-chart-1" aria-hidden />
        Revenue
        <span className="ml-auto pl-4 font-semibold text-foreground">
          {formatMoney(point.revenue)}
        </span>
      </p>
      <p className="mt-0.5 pl-4 text-xs text-muted-foreground">
        {point.orders} {point.orders === 1 ? "order" : "orders"}
      </p>
    </div>
  );
};

export function LChart({ orders }: LChartProps) {
  const chartData = buildMonthlyRevenue(orders);

  return (
    <div className="h-full w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="hsl(var(--chart-1))" stopOpacity={0.22} />
              <stop offset="100%" stopColor="hsl(var(--chart-1))" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="4 4" vertical={false} />
          <XAxis
            dataKey="month"
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
            tickMargin={10}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            width={48}
            tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
            tickFormatter={formatAxis}
          />
          <Tooltip
            content={<RevenueTooltip />}
            cursor={{ stroke: "hsl(var(--muted-foreground))", strokeDasharray: "4 4" }}
          />
          <Area
            type="monotone"
            dataKey="revenue"
            name="Revenue"
            stroke="hsl(var(--chart-1))"
            strokeWidth={2}
            fill="url(#revenueFill)"
            dot={false}
            activeDot={{ r: 5, strokeWidth: 2, stroke: "hsl(var(--card))" }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
