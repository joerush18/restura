"use client";

import * as React from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

import type { IOrder } from "@restura/types";

interface DChartProps {
  orders: IOrder[];
}

// Fixed order, never cycled. Slices past the top 4 fold into "Other".
const SERIES_COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-5))",
];
const OTHER_COLOR = "hsl(var(--muted-foreground) / 0.45)";

const formatMoney = (value: number) =>
  `$${value.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;

function buildTopDishes(orders: IOrder[]) {
  const byDish = new Map<string, number>();
  orders.forEach((order) =>
    order.orderItems.forEach((item) => {
      const name = item.menu?.title || "Unknown item";
      byDish.set(name, (byDish.get(name) || 0) + item.total);
    }),
  );

  const sorted = Array.from(byDish.entries()).sort((a, b) => b[1] - a[1]);
  const total = sorted.reduce((sum, [, v]) => sum + v, 0);
  const top = sorted.slice(0, SERIES_COLORS.length);
  const otherTotal = sorted
    .slice(SERIES_COLORS.length)
    .reduce((sum, [, v]) => sum + v, 0);

  const rows = top.map(([name, sales], i) => ({
    name,
    sales,
    color: SERIES_COLORS[i],
  }));
  if (otherTotal > 0) rows.push({ name: "Other", sales: otherTotal, color: OTHER_COLOR });

  return {
    total,
    rows: rows.map((r) => ({
      ...r,
      percentage: total > 0 ? Math.round((r.sales / total) * 100) : 0,
    })),
  };
}

const SliceTooltip = ({ active, payload }: any) => {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-lg border border-border bg-popover px-3 py-2 text-sm shadow-elevated">
      <p className="font-semibold text-foreground">{d.name}</p>
      <p className="text-muted-foreground">
        {formatMoney(d.sales)} · {d.percentage}%
      </p>
    </div>
  );
};

export function DChart({ orders }: DChartProps) {
  const { rows, total } = React.useMemo(() => buildTopDishes(orders), [orders]);

  if (rows.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center text-center">
        <p className="text-sm font-medium text-foreground">No sales yet</p>
        <p className="mt-1 text-xs text-muted-foreground">
          Your best-selling dishes will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col gap-5">
      <div className="relative h-[180px] shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={rows}
              dataKey="sales"
              nameKey="name"
              innerRadius="68%"
              outerRadius="100%"
              paddingAngle={rows.length > 1 ? 2 : 0}
              cornerRadius={4}
              stroke="hsl(var(--card))"
              strokeWidth={2}
            >
              {rows.map((row) => (
                <Cell key={row.name} fill={row.color} />
              ))}
            </Pie>
            <Tooltip content={<SliceTooltip />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xs text-muted-foreground">Total</span>
          <span className="text-xl font-bold text-foreground">
            {formatMoney(total)}
          </span>
        </div>
      </div>

      {/* Legend doubles as the data table: name, value and share for every slice */}
      <ul className="space-y-2.5">
        {rows.map((row) => (
          <li key={row.name} className="flex items-center gap-3 text-sm">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: row.color }}
              aria-hidden
            />
            <span className="min-w-0 flex-1 truncate text-foreground">
              {row.name}
            </span>
            <span className="font-semibold tabular-nums text-foreground">
              {formatMoney(row.sales)}
            </span>
            <span className="w-10 text-right tabular-nums text-muted-foreground">
              {row.percentage}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
