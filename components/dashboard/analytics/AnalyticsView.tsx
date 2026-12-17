"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Download,
  PiggyBank,
  Repeat,
} from "lucide-react";
import { Card } from "@restura/components/ui/card";
import { Button } from "@restura/components/ui/button";
import { Skeleton } from "@restura/components/ui/skeleton";
import { cn } from "@restura/lib/utils";
import useBusiness from "@restura/hooks/useBusiness";
import { useLiveFeed } from "@restura/components/dashboard/live/LiveFeedProvider";
import {
  getAnalytics,
  getAnalyticsCsv,
} from "@restura/actions/analytics/action";
import type { Analytics, Kpi, Period } from "@restura/lib/analytics/aggregate";
import { showErrorToast } from "@restura/lib/utils/toast-utils";
import { ColumnChart, EmptyChart, RankBars, TrendChart, money } from "./charts";
import Busy from "@restura/components/custom/Busy";

const PERIOD_LABELS: Record<Period, string> = {
  today: "Today",
  "7d": "7 days",
  "30d": "30 days",
  "90d": "90 days",
};
const VERSUS: Record<Period, string> = {
  today: "vs yesterday so far",
  "7d": "vs previous 7 days",
  "30d": "vs previous 30 days",
  "90d": "vs previous 90 days",
};
const TYPE_LABELS: Record<string, string> = {
  DINE_IN: "Dine-in",
  TAKEAWAY: "Takeaway",
  DELIVERY: "Delivery",
};
const hourLabel = (h: number) =>
  h === 0 ? "12am" : h < 12 ? `${h}am` : h === 12 ? "12pm" : `${h - 12}pm`;

function Change({ kpi, period }: { kpi: Kpi; period: Period }) {
  if (kpi.change === null) {
    return (
      <p className="mt-2 text-xs text-muted-foreground">
        {kpi.value ? "New this period" : "No data yet"}
      </p>
    );
  }
  const pct = Math.round(kpi.change * 100);
  const up = pct >= 0;
  return (
    <p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
      <span
        className={cn(
          "inline-flex items-center gap-0.5 font-semibold",
          up ? "text-success" : "text-destructive",
        )}
      >
        {up ? (
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
        ) : (
          <ArrowDownRight className="h-3.5 w-3.5" aria-hidden />
        )}
        {up ? "+" : ""}
        {pct}%
      </span>
      {VERSUS[period]}
    </p>
  );
}

function Panel({
  title,
  hint,
  children,
  className,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Card className={cn("p-6", className)}>
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 className="text-base font-semibold text-foreground">{title}</h2>
        {hint && (
          <span className="whitespace-nowrap text-xs text-muted-foreground">
            {hint}
          </span>
        )}
      </div>
      {children}
    </Card>
  );
}

export default function AnalyticsView() {
  const { businessId } = useBusiness();
  const { ordersVersion } = useLiveFeed();
  const [period, setPeriod] = useState<Period>("7d");
  const [data, setData] = useState<Analytics | null>(null);
  const [failed, setFailed] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [retry, setRetry] = useState(0);
  const [shown, setShown] = useState<Period | null>(null); // period the numbers on screen belong to

  useEffect(() => {
    if (!businessId) return;
    let cancelled = false;
    setFailed(false);
    getAnalytics(businessId, period, new Date().getTimezoneOffset())
      .then((d) => {
        if (cancelled) return;
        setData(d);
        setShown(period);
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [businessId, period, ordersVersion, retry]);

  const download = async () => {
    setDownloading(true);
    try {
      const csv = await getAnalyticsCsv(
        businessId,
        period,
        new Date().getTimezoneOffset(),
      );
      const url = URL.createObjectURL(
        new Blob([csv], { type: "text/csv;charset=utf-8" }),
      );
      const a = Object.assign(document.createElement("a"), {
        href: url,
        download: `orders-${period}-${new Date().toLocaleDateString("en-CA")}.csv`, // en-CA = local YYYY-MM-DD
      });
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      showErrorToast(
        "Download failed",
        "Couldn't export orders. Please try again.",
      );
    } finally {
      setDownloading(false);
    }
  };

  const loading = !data && !failed;
  const k = data?.kpis;
  const hasOrders = !!k && k.orders.value > 0;
  const tiles: { label: string; kpi?: Kpi; show: (n: number) => string }[] = [
    { label: "Revenue", kpi: k?.revenue, show: (n) => money(n, true) },
    { label: "Orders", kpi: k?.orders, show: (n) => String(n) },
    { label: "Average order", kpi: k?.aov, show: (n) => money(n, true) },
    {
      label: "Average rating",
      kpi: k?.rating,
      show: (n) => (n ? `${n.toFixed(1)} ★` : "—"),
    },
  ];

  const stale = !!data && shown !== period;

  return (
    <div className="space-y-8" aria-busy={loading || stale}>
      {/* Header */}
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
            <BarChart3 className="h-4 w-4" aria-hidden />
            Analytics
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">
            How the business is doing
          </h1>
          <p className="text-muted-foreground">
            Real numbers from your orders and reviews. Cancelled orders
            aren&apos;t counted.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div
            role="radiogroup"
            aria-label="Period"
            className="inline-flex rounded-full bg-muted p-1"
          >
            {(Object.keys(PERIOD_LABELS) as Period[]).map((p) => (
              <button
                key={p}
                type="button"
                role="radio"
                aria-checked={period === p}
                onClick={() => setPeriod(p)}
                className={cn(
                  "min-h-[36px] rounded-full px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  period === p
                    ? "bg-card text-foreground shadow-soft"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {PERIOD_LABELS[p]}
              </button>
            ))}
          </div>
          <Button
            variant="outline"
            onClick={download}
            disabled={downloading || !hasOrders}
            className="rounded-full"
          >
            <Download className="mr-2 h-4 w-4" aria-hidden />
            {downloading ? <Busy>Preparing…</Busy> : "Download CSV"}
          </Button>
        </div>
      </div>

      {failed && (
        <Card className="p-6 text-sm text-muted-foreground">
          Couldn&apos;t load analytics.{" "}
          <button
            type="button"
            className="font-medium text-primary underline-offset-4 hover:underline"
            onClick={() => setRetry((n) => n + 1)}
          >
            Try again
          </button>
        </Card>
      )}

      <div
        className={cn("space-y-8 transition-opacity", stale && "opacity-60")}
      >
        {/* KPI tiles */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {tiles.map((t) => (
            <Card key={t.label} className="p-5">
              <p className="text-sm font-medium text-muted-foreground">
                {t.label}
              </p>
              {loading || !t.kpi ? (
                <Skeleton className="mt-2 h-8 w-24" />
              ) : (
                <>
                  <p className="mt-1 text-2xl font-bold tracking-tight tabular-nums text-foreground">
                    {t.show(t.kpi.value)}
                  </p>
                  <Change kpi={t.kpi} period={period} />
                </>
              )}
            </Card>
          ))}
        </div>

        {/* Highlights */}
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="flex items-start gap-4 border-transparent bg-accent p-6">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <PiggyBank className="h-5 w-5" aria-hidden />
            </div>
            <div>
              <p className="text-sm font-medium text-accent-foreground">
                Kept vs. delivery apps
              </p>
              {loading ? (
                <Skeleton className="mt-2 h-8 w-28" />
              ) : (
                <p className="mt-1 text-2xl font-bold tracking-tight tabular-nums text-foreground">
                  {money(data?.kept ?? 0, true)}
                </p>
              )}
              <p className="mt-1 text-xs text-accent-foreground/80">
                Estimate: 25% typical app commission on{" "}
                {money(k?.revenue.value ?? 0, true)} of direct orders.
              </p>
            </div>
          </Card>
          <Card className="flex items-start gap-4 p-6">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-muted text-foreground">
              <Repeat className="h-5 w-5" aria-hidden />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                Repeat customers
              </p>
              {loading ? (
                <Skeleton className="mt-2 h-8 w-16" />
              ) : (
                <p className="mt-1 text-2xl font-bold tracking-tight tabular-nums text-foreground">
                  {data?.repeatRate == null
                    ? "—"
                    : `${Math.round(data.repeatRate * 100)}%`}
                </p>
              )}
              <p className="mt-1 text-xs text-muted-foreground">
                Customers who ordered more than once in this period.
              </p>
            </div>
          </Card>
        </div>

        {/* Trend + order types */}
        <div className="grid gap-4 lg:grid-cols-3">
          <Panel
            title="Revenue"
            hint={period === "today" ? "By hour" : "By day"}
            className="lg:col-span-2"
          >
            <div className="h-64">
              {loading ? (
                <Skeleton className="h-full w-full rounded-2xl" />
              ) : hasOrders ? (
                <TrendChart data={data!.trend} />
              ) : (
                <EmptyChart text="No orders in this period yet." />
              )}
            </div>
          </Panel>
          <Panel title="Order types">
            {loading ? (
              <Skeleton className="h-40 w-full rounded-2xl" />
            ) : hasOrders ? (
              <RankBars
                rows={data!.types.map((t) => ({
                  label: TYPE_LABELS[t.type] ?? t.type,
                  value: t.orders,
                }))}
                format={(n) => `${n} ${n === 1 ? "order" : "orders"}`}
              />
            ) : (
              <EmptyChart text="No orders yet." />
            )}
          </Panel>
        </div>

        {/* Categories + hours */}
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel
            title="Sales by category"
            hint="Item sales, before delivery fees"
          >
            {loading ? (
              <Skeleton className="h-48 w-full rounded-2xl" />
            ) : data!.categories.length ? (
              <RankBars
                rows={data!.categories.map((c) => ({
                  label: c.name,
                  value: c.revenue,
                }))}
                format={(n) => money(n, true)}
              />
            ) : (
              <EmptyChart text="Category sales appear once orders come in." />
            )}
          </Panel>
          <Panel title="Busiest hours" hint="Orders placed">
            <div className="h-56">
              {loading ? (
                <Skeleton className="h-full w-full rounded-2xl" />
              ) : hasOrders ? (
                <ColumnChart
                  unit="orders"
                  data={data!.hours.map((h) => ({
                    label: hourLabel(h.hour),
                    value: h.orders,
                  }))}
                />
              ) : (
                <EmptyChart text="Your busy hours will show here." />
              )}
            </div>
          </Panel>
        </div>

        {/* Top dishes */}
        <Panel title="Top dishes" hint="By quantity sold">
          {loading ? (
            <Skeleton className="h-40 w-full rounded-2xl" />
          ) : data!.topDishes.length ? (
            <RankBars
              rows={data!.topDishes.map((d) => ({
                label: d.title,
                value: d.quantity,
                note: money(d.revenue, true),
              }))}
              format={(n) => `${n} sold`}
            />
          ) : (
            <EmptyChart text="Your best sellers will show here." />
          )}
        </Panel>
      </div>
    </div>
  );
}
