import { Card } from "@restura/components/ui/card";
import { cn } from "@restura/lib/utils";
import { Clock, DollarSign, Receipt, ShoppingBag } from "lucide-react";
import { Skeleton } from "@restura/components/ui/skeleton";

interface AnalyticsTilesProps {
  totalRevenue: number;
  totalOrders: number;
  pendingOrders: number;
  todayRevenue: number;
  todayOrders: number;
  loading?: boolean;
}

const money = (v: number) =>
  `$${v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const AnalyticsTiles = ({
  totalRevenue,
  totalOrders,
  pendingOrders,
  todayRevenue,
  todayOrders,
  loading,
}: AnalyticsTilesProps) => {
  const avgOrder = totalOrders > 0 ? totalRevenue / totalOrders : 0;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <AnalyticsTile
        title="Total revenue"
        value={money(totalRevenue)}
        detail={`${money(todayRevenue)} today`}
        icon={DollarSign}
        tone="chart-1"
        loading={loading}
      />
      <AnalyticsTile
        title="Total orders"
        value={totalOrders.toLocaleString()}
        detail={`${todayOrders} placed today`}
        icon={Receipt}
        tone="chart-3"
        loading={loading}
      />
      <AnalyticsTile
        title="Average order"
        value={money(avgOrder)}
        detail={`Across ${totalOrders} ${totalOrders === 1 ? "order" : "orders"}`}
        icon={ShoppingBag}
        tone="chart-5"
        loading={loading}
      />
      <AnalyticsTile
        title="Pending orders"
        value={pendingOrders.toString()}
        detail={pendingOrders > 0 ? "Waiting for confirmation" : "All caught up"}
        icon={Clock}
        tone="chart-2"
        emphasis={pendingOrders > 0}
        loading={loading}
      />
    </div>
  );
};

type Tone = "chart-1" | "chart-2" | "chart-3" | "chart-5";

const toneClasses: Record<Tone, string> = {
  "chart-1": "bg-chart-1/10 text-chart-1",
  "chart-2": "bg-chart-2/10 text-chart-2",
  "chart-3": "bg-chart-3/10 text-chart-3",
  "chart-5": "bg-chart-5/10 text-chart-5",
};

const AnalyticsTile = ({
  icon: Icon,
  title,
  value,
  detail,
  tone,
  emphasis,
  loading,
}: {
  title: string;
  value: string;
  detail: string;
  icon: React.ElementType;
  tone: Tone;
  emphasis?: boolean;
  loading?: boolean;
}) => (
  <Card
    className={cn(
      "p-5 transition-shadow hover:shadow-elevated",
      emphasis && "border-highlight/40 ring-1 ring-highlight/20",
    )}
  >
    <div className="flex items-start justify-between gap-3">
      <p className="text-sm font-medium text-muted-foreground">{title}</p>
      <span
        className={cn(
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
          toneClasses[tone],
        )}
      >
        <Icon className="h-5 w-5" aria-hidden />
      </span>
    </div>
    {loading ? (
      <Skeleton className="mt-2 h-8 w-28" />
    ) : (
      <p className="mt-1 text-[28px] font-bold leading-tight tracking-tight tabular-nums text-foreground">
        {value}
      </p>
    )}
    <p
      className={cn(
        "mt-2 text-xs font-medium",
        emphasis ? "text-highlight" : "text-muted-foreground",
        loading && "invisible", // its numbers aren't real until loaded
      )}
    >
      {detail}
    </p>
  </Card>
);
