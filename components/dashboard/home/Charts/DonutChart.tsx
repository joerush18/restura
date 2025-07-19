"use client";

import * as React from "react";
import { TrendingUp, PieChart, Activity, Award } from "lucide-react";
import {
  Cell,
  Pie,
  PieChart as RechartsPieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { OrderStatus } from "@prisma/client";

interface Order {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  total: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryAddress: string;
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

interface DChartProps {
  orders: Order[];
}

export function DChart({ orders }: DChartProps) {
  // Generate real chart data from orders
  const generateChartData = () => {
    const categoryMap = new Map<string, number>();

    // Aggregate sales by category from order items
    orders.forEach((order) => {
      order.orderItems.forEach((item) => {
        const category = item.menu.title.split(" ")[0]; // Simple category extraction
        const currentTotal = categoryMap.get(category) || 0;
        categoryMap.set(category, currentTotal + item.total);
      });
    });

    // Convert to chart data format
    const colors = [
      "#3B82F6",
      "#10B981",
      "#F59E0B",
      "#EF4444",
      "#8B5CF6",
      "#EC4899",
      "#06B6D4",
    ];
    const totalSales = Array.from(categoryMap.values()).reduce(
      (sum, sales) => sum + sales,
      0
    );

    return Array.from(categoryMap.entries()).map(
      ([category, sales], index) => ({
        category: category || "Other",
        sales: sales,
        percentage: totalSales > 0 ? Math.round((sales / totalSales) * 100) : 0,
        color: colors[index % colors.length],
      })
    );
  };

  const chartData = generateChartData();
  const totalSales = React.useMemo(() => {
    return chartData.reduce((acc, curr) => acc + curr.sales, 0);
  }, [chartData]);

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white p-3 rounded-lg shadow-lg border border-gray-200">
          <p className="font-semibold text-gray-900">{data.category}</p>
          <p className="text-sm text-gray-600">
            Sales: ${data.sales.toLocaleString()}
          </p>
          <p className="text-sm text-gray-500">{data.percentage}% of total</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="w-full h-full flex flex-col">
      {/* Chart Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-purple-100 rounded-lg">
            <Activity className="h-5 w-5 text-purple-600" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-900">
              Category Distribution
            </h3>
            <p className="text-sm text-gray-500">Sales by category</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold text-purple-600">{totalSales}</p>
          <p className="text-xs text-gray-500">Total Sales</p>
        </div>
      </div>

      {/* Chart Container */}
      <div className="flex-1 min-h-[280px] flex items-center justify-center">
        <ResponsiveContainer width="100%" height="100%">
          <RechartsPieChart>
            <Pie
              data={chartData}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={100}
              paddingAngle={2}
              dataKey="sales"
            >
              {chartData.map((entry: any, index: number) => (
                <Cell
                  key={`cell-${index}`}
                  fill={entry.color}
                  stroke="white"
                  strokeWidth={2}
                />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
          </RechartsPieChart>
        </ResponsiveContainer>
      </div>

      {/* Chart Legend */}
      <div className="mt-6 pt-4 border-t border-gray-100">
        <div className="grid grid-cols-2 gap-3">
          {chartData.map((item: any, index: number) => (
            <div key={index} className="flex items-center gap-2">
              <div
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: item.color }}
              ></div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">
                  {item.category}
                </p>
                <p className="text-xs text-gray-500">
                  {item.percentage}% • ${item.sales.toLocaleString()}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Performance Indicator */}
        <div className="mt-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-green-600">
            <TrendingUp className="h-4 w-4" />
            <span className="text-sm font-medium">+8.3% from last month</span>
          </div>
        </div>
      </div>
    </div>
  );
}
