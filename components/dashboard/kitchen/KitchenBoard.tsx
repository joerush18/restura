"use client";

import { useAccess } from "@restura/components/dashboard/team/AccessProvider";

import React, { useEffect, useRef, useState } from "react";
import {
  ChefHat,
  Clock,
  Maximize2,
  Minimize2,
  MoreHorizontal,
} from "lucide-react";
import { Button } from "@restura/components/ui/button";
import { Skeleton } from "@restura/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@restura/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@restura/components/ui/dropdown-menu";
import { cn } from "@restura/lib/utils";
import useBusiness from "@restura/hooks/useBusiness";
import { useLiveFeed } from "@restura/components/dashboard/live/LiveFeedProvider";
import {
  getAcceptingOrders,
  getKitchenTickets,
  setAcceptingOrders,
  type KitchenTicket,
} from "@restura/actions/kitchen/action";
import { Switch } from "@restura/components/ui/switch";
import { updateOrderStatus } from "@restura/actions/order/action";
import {
  ACCEPT_WITHIN_MIN,
  nextStatus,
  urgency,
} from "@restura/lib/orders/kitchen";
import { showErrorToast } from "@restura/lib/utils/toast-utils";
import type { OrderStatus } from "@prisma/client";
import Busy from "@restura/components/custom/Busy";
import PaymentChip from "@restura/components/dashboard/order/PaymentChip";

const COLUMNS = [
  { title: "New", statuses: ["PENDING", "CONFIRMED"] },
  { title: "Cooking", statuses: ["PREPARING"] },
  { title: "Ready", statuses: ["READY"] },
];

const DONE_LABEL: Record<string, string> = {
  DINE_IN: "Served",
  TAKEAWAY: "Picked up",
  DELIVERY: "Sent out",
};
const ACTION_LABEL = (t: KitchenTicket) =>
  t.status === "PENDING"
    ? "Accept order"
    : t.status === "PREPARING"
      ? "Mark ready"
      : t.status === "READY"
        ? `Done · ${DONE_LABEL[t.orderType] ?? "Done"}`
        : "Start cooking";
const where = (t: KitchenTicket) =>
  t.orderType === "DINE_IN"
    ? (t.tableName ?? "Dine-in")
    : t.orderType === "TAKEAWAY"
      ? "Takeaway"
      : "Delivery";
const shortNumber = (n: string) => n.split("-").pop() ?? n;

function Ticket({
  t,
  now,
  busy,
  onAdvance,
  onCancel,
}: {
  t: KitchenTicket;
  now: Date;
  busy: boolean;
  onAdvance: () => void;
  onCancel: () => void;
}) {
  const minutes = Math.max(
    0,
    Math.floor((now.getTime() - new Date(t.createdAt).getTime()) / 60_000),
  );
  const state =
    t.status === "READY"
      ? "on-time"
      : urgency(
          new Date(t.createdAt),
          t.items.map((i) => i.prepMinutes),
          now,
        );
  return (
    <li
      className={cn(
        "rounded-2xl border border-border border-l-4 bg-card p-4 shadow-soft",
        state === "on-time" && "border-l-border",
        state === "late" && "border-l-warning",
        state === "very-late" && "border-l-destructive",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-xl font-bold tracking-tight text-foreground">
            {where(t)}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            #{shortNumber(t.orderNumber)} · {t.customerName}
          </p>
          <PaymentChip paymentStatus={t.paymentStatus} paymentMethod={t.paymentMethod} className="mt-1" />
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums",
              state === "on-time" && "bg-muted text-muted-foreground",
              state === "late" && "bg-warning/15 text-warning",
              state === "very-late" && "bg-destructive/10 text-destructive",
            )}
          >
            <Clock className="h-3.5 w-3.5" aria-hidden />
            {minutes} min
            {state !== "on-time" && (
              <span className="sr-only"> ({state.replace("-", " ")})</span>
            )}
          </span>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-9 w-9 rounded-full"
                aria-label={`More for order ${shortNumber(t.orderNumber)}`}
              >
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onSelect={onCancel}
              >
                Cancel order
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <ul className="mt-3 space-y-1.5">
        {t.items.map((i) => (
          <li key={i.id} className="flex gap-3 text-base leading-snug">
            <span className="w-8 shrink-0 font-bold tabular-nums text-foreground">
              {i.quantity}×
            </span>
            <span className="text-foreground">
              {i.title}
              {/* Cooks need the choices as much as the dish, so they sit right under it. */}
              {i.detail && <span className="block text-sm font-semibold text-primary">{i.detail}</span>}
            </span>
          </li>
        ))}
      </ul>
      {t.deliveryInstructions && (
        <p className="mt-3 rounded-lg bg-muted px-3 py-2 text-sm text-foreground">
          “{t.deliveryInstructions}”
        </p>
      )}

      {t.status === "PENDING" && (
        <p className="mt-3 text-sm font-medium text-warning">
          Not accepted yet · auto-cancels in{" "}
          {Math.max(1, ACCEPT_WITHIN_MIN - minutes)} min
        </p>
      )}
      <Button
        onClick={onAdvance}
        disabled={busy}
        className="mt-4 h-12 w-full rounded-xl text-base font-semibold"
        variant={t.status === "READY" ? "outline" : "default"}
      >
        {busy ? <Busy>Saving…</Busy> : ACTION_LABEL(t)}
      </Button>
    </li>
  );
}

export default function KitchenBoard() {
  const { businessId } = useBusiness();
  const { ordersVersion, refresh } = useLiveFeed();
  const [tickets, setTickets] = useState<KitchenTicket[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [now, setNow] = useState(() => new Date());
  const [full, setFull] = useState(false);
  const [cancelling, setCancelling] = useState<KitchenTicket | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const access = useAccess();
  const [accepting, setAccepting] = useState<boolean | null>(null);

  useEffect(() => {
    if (businessId)
      getAcceptingOrders(businessId)
        .then(setAccepting)
        .catch(() => {});
  }, [businessId]);

  const toggleAccepting = async (on: boolean) => {
    setAccepting(on);
    try {
      await setAcceptingOrders(businessId, on);
    } catch {
      setAccepting(!on);
      showErrorToast(
        "Couldn't update",
        "Online ordering wasn't changed. Please try again.",
      );
    }
  };

  useEffect(() => {
    if (!businessId) return;
    let cancelled = false;
    getKitchenTickets(businessId)
      .then((t) => !cancelled && setTickets(t))
      .catch(() => !cancelled && setTickets((prev) => prev ?? []));
    return () => {
      cancelled = true;
    };
  }, [businessId, ordersVersion]);

  // Timers tick every 30s so "late" colours update without a refetch.
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const onChange = () =>
      setFull(document.fullscreenElement === boardRef.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const move = async (t: KitchenTicket, status: OrderStatus) => {
    setBusy(t.id);
    try {
      await updateOrderStatus(t.id, status);
      setTickets((prev) =>
        (prev ?? []).flatMap((x) =>
          x.id !== t.id
            ? [x]
            : status === "DELIVERED" || status === "CANCELLED"
              ? []
              : [{ ...x, status }],
        ),
      );
      refresh();
    } catch {
      showErrorToast(
        "Couldn't update",
        "The order wasn't changed. Please try again.",
      );
    } finally {
      setBusy(null);
    }
  };

  const toggleFull = () =>
    document.fullscreenElement
      ? document.exitFullscreen()
      : boardRef.current?.requestFullscreen().catch(() => {});

  return (
    <div
      ref={boardRef}
      className={cn("space-y-6", full && "overflow-y-auto bg-background p-6")}
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
            <ChefHat className="h-4 w-4" aria-hidden />
            Kitchen
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">
            What to cook next
          </h1>
          <p className="text-muted-foreground">
            Accept new orders within 10 minutes or they cancel. Amber = running
            late, red = 10+ minutes over.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label
            className={cn(
              "flex h-11 cursor-pointer items-center gap-3 rounded-full border px-4 text-sm font-semibold",
              accepting === false
                ? "border-warning/40 bg-warning/10 text-warning"
                : "border-border text-foreground",
            )}
          >
            <Switch
              checked={accepting ?? true}
              disabled={accepting === null || !access.has("kitchen.pause")}
              onCheckedChange={toggleAccepting}
              aria-label="Taking online orders"
            />
            {accepting === false
              ? "Online orders paused"
              : "Taking online orders"}
          </label>
          <Button
            variant="outline"
            onClick={toggleFull}
            className="h-11 rounded-full"
          >
            {full ? (
              <Minimize2 className="mr-2 h-4 w-4" aria-hidden />
            ) : (
              <Maximize2 className="mr-2 h-4 w-4" aria-hidden />
            )}
            {full ? "Exit full screen" : "Full screen"}
          </Button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {COLUMNS.map((col) => {
          const list = (tickets ?? []).filter((t) =>
            col.statuses.includes(t.status),
          );
          return (
            <section
              key={col.title}
              aria-label={`${col.title} orders`}
              className="rounded-3xl bg-muted/60 p-3"
            >
              <h2 className="flex items-center justify-between px-2 pb-3 pt-1 text-sm font-semibold text-foreground">
                {col.title}
                <span className="rounded-full bg-card px-2.5 py-0.5 text-xs tabular-nums text-muted-foreground">
                  {tickets ? list.length : "–"}
                </span>
              </h2>
              {!tickets ? (
                <Skeleton className="h-48 w-full rounded-2xl" />
              ) : list.length ? (
                <ul className="space-y-3">
                  {list.map((t) => (
                    <Ticket
                      key={t.id}
                      t={t}
                      now={now}
                      busy={busy === t.id}
                      onAdvance={() => {
                        const next = nextStatus(t.status);
                        if (next) move(t, next);
                      }}
                      onCancel={() => setCancelling(t)}
                    />
                  ))}
                </ul>
              ) : (
                <p className="rounded-2xl border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
                  Nothing here.
                </p>
              )}
            </section>
          );
        })}
      </div>

      <AlertDialog
        open={!!cancelling}
        onOpenChange={(o) => !o && setCancelling(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel this order?</AlertDialogTitle>
            <AlertDialogDescription>
              {cancelling &&
                `Order #${shortNumber(cancelling.orderNumber)} for ${cancelling.customerName} will be cancelled and removed from the kitchen.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => cancelling && move(cancelling, "CANCELLED")}
            >
              Cancel order
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
