import { Card } from "@restura/components/ui/card";
import { cn } from "@restura/lib/utils";
import {
  TrendingUp,
  ShoppingBag,
  Calendar,
  Users,
  DollarSign,
  Package,
  Clock,
  Star,
  Receipt,
  UserCheck,
  TrendingDown,
  Activity,
} from "lucide-react";

interface AnalyticsTilesProps {
  totalRevenue: number;
  totalOrders: number;
  pendingOrders: number;
  todayRevenue: number;
}

export const AnalyticsTiles = ({
  totalRevenue,
  totalOrders,
  pendingOrders,
  todayRevenue,
}: AnalyticsTilesProps) => {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 mt-6">
      <AnalyticsTile
        title="Total Revenue"
        value={`$${totalRevenue.toFixed(2)}`}
        change="+12.5%"
        icon={<DollarSign className="h-5 w-5" />}
        gradient="from-green-500 to-emerald-600"
        bgGradient="from-green-50 to-emerald-50"
        trend="up"
      />
      <AnalyticsTile
        title="Total Orders"
        value={totalOrders.toString()}
        change="+8.2%"
        icon={<Receipt className="h-5 w-5" />}
        gradient="from-blue-500 to-indigo-600"
        bgGradient="from-blue-50 to-indigo-50"
        trend="up"
      />
      <AnalyticsTile
        title="Pending Orders"
        value={pendingOrders.toString()}
        change="Requires attention"
        icon={<Clock className="h-5 w-5" />}
        gradient="from-orange-500 to-red-600"
        bgGradient="from-orange-50 to-red-50"
        trend="up"
      />
      <AnalyticsTile
        title="Today's Revenue"
        value={`$${todayRevenue.toFixed(2)}`}
        change="Real-time data"
        icon={<TrendingUp className="h-5 w-5" />}
        gradient="from-purple-500 to-violet-600"
        bgGradient="from-purple-50 to-violet-50"
        trend="up"
      />
    </div>
  );
};

interface AnalyticsTileProps {
  title: string;
  value: string;
  change: string;
  icon: React.ReactNode;
  gradient: string;
  bgGradient: string;
  trend: "up" | "down" | "neutral";
}

const AnalyticsTile = ({
  icon,
  title,
  value,
  change,
  gradient,
  bgGradient,
  trend,
}: AnalyticsTileProps) => {
  return (
    <Card
      className={cn(
        "p-6 border-0 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1",
        `bg-gradient-to-br ${bgGradient}`
      )}
    >
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
          <div className="flex items-center space-x-1">
            {trend === "up" ? (
              <TrendingUp className="h-3 w-3 text-green-500" />
            ) : trend === "down" ? (
              <TrendingDown className="h-3 w-3 text-red-500" />
            ) : (
              <Activity className="h-3 w-3 text-gray-500" />
            )}
            <span
              className={cn(
                "text-xs font-medium",
                trend === "up"
                  ? "text-green-600"
                  : trend === "down"
                  ? "text-red-600"
                  : "text-gray-600"
              )}
            >
              {change}
            </span>
          </div>
        </div>
        <div
          className={cn(
            "p-3 rounded-xl shadow-md",
            `bg-gradient-to-br ${gradient}`
          )}
        >
          <div className="text-white">{icon}</div>
        </div>
      </div>
    </Card>
  );
};
