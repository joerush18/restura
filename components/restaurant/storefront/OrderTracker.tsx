"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Check, Copy, Link2, Phone } from "lucide-react";
import { cn } from "@restura/lib/utils";
import { trackOrder, type TrackedOrder } from "@restura/actions/track/action";
import { orderCode, trackStep } from "@restura/lib/orders/kitchen";
import { fieldLabel, inkButton, underlineField } from "./styles";
import { getRecentOrders, rememberOrder, trackUrl, type RecentOrder } from "./recentOrders";
import Busy from "@restura/components/custom/Busy";
import { useCart } from "@restura/components/restaurant/CartProvider";

const REFRESH_MS = 15_000;
const PAYING_REFRESH_MS = 3_000;
const STEPS = ["Received", "Accepted", "Cooking", "Ready", "Done"];
const money = (n: number) => `$${n.toFixed(2)}`;
const time = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

function headline(o: TrackedOrder): { title: string; detail: string } {
  const where = o.orderType === "DINE_IN" ? (o.tableName ? `to ${o.tableName}` : "to your table") : "";
  switch (o.status) {
    case "AWAITING_PAYMENT":
      return { title: "Confirming your payment…", detail: "This takes a few seconds. Keep this page open." };
    case "PENDING":
      return { title: "Sent to the restaurant.", detail: "Waiting for them to accept it, usually a minute or two." };
    case "CONFIRMED":
      return { title: "Accepted.", detail: "It's in the queue. Cooking starts shortly." };
    case "PREPARING":
      return { title: "On the stove.", detail: "The kitchen is cooking your order now." };
    case "READY":
      return o.orderType === "TAKEAWAY"
        ? { title: "Ready to pick up.", detail: "Come to the counter and give your code." }
        : o.orderType === "DELIVERY"
          ? { title: "Ready.", detail: "It's packed and about to head out to you." }
          : { title: "Ready.", detail: `It's on its way ${where}.` };
    case "DELIVERED":
      return {
        title: "Enjoy.",
        detail: o.orderType === "DELIVERY" ? "Your order is on its way to you." : "Your order is complete. Thanks for eating with us.",
      };
    default:
      return { title: "Cancelled.", detail: "This order was cancelled and won't be made." };
  }
}

function CopyButton({ text, label, icon: Icon }: { text: string; label: string; icon: typeof Copy }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={() =>
        navigator.clipboard?.writeText(text).then(() => {
          setDone(true);
          setTimeout(() => setDone(false), 2000);
        })
      }
      className="inline-flex h-11 items-center gap-2 rounded-full border border-foreground/15 px-4 text-sm font-semibold transition-colors hover:bg-foreground/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {done ? <Check className="h-4 w-4 text-primary" aria-hidden /> : <Icon className="h-4 w-4" aria-hidden />}
      <span aria-live="polite">{done ? "Copied" : label}</span>
    </button>
  );
}

export default function OrderTracker({
  business,
  base,
  initialCode,
  afterPayment = false,
}: {
  business: { id: string; phone: string | null };
  base: string;
  initialCode: string | null;
  /** Arrived back from Stripe's payment page. */
  afterPayment?: boolean;
}) {
  const { clearCart } = useCart();
  const [cleared, setCleared] = useState(false);
  const [input, setInput] = useState(initialCode ?? "");
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "missing">("idle");
  const [recent, setRecent] = useState<RecentOrder[]>([]);
  const [origin, setOrigin] = useState("");

  const look = useCallback(
    async (raw: string, quiet = false) => {
      const code = orderCode(raw);
      if (!code) return setState("missing");
      if (!quiet) setState("loading");
      try {
        const found = await trackOrder(business.id, code);
        if (!found) return quiet || setState("missing");
        setOrder(found);
        setState("idle");
        rememberOrder(business.id, found.code);
        setRecent(getRecentOrders(business.id));
        if (!quiet) window.history.replaceState(null, "", trackUrl(base, found.code));
      } catch {
        if (!quiet) setState("missing");
      }
    },
    [business.id, base]
  );

  useEffect(() => {
    setOrigin(window.location.origin);
    setRecent(getRecentOrders(business.id));
    if (initialCode) look(initialCode);
  }, [business.id, initialCode, look]);

  // Refresh while the order is still moving and the tab is visible.
  const live = order && order.status !== "DELIVERED" && order.status !== "CANCELLED";
  const confirming = order?.status === "AWAITING_PAYMENT";
  useEffect(() => {
    if (!live || !order) return;
    const id = setInterval(() => document.visibilityState === "visible" && look(order.code, true), confirming ? PAYING_REFRESH_MS : REFRESH_MS);
    return () => clearInterval(id);
  }, [live, confirming, order, look]);

  // Paid: the order is real now, so empty the cart (once). An unpaid return keeps it.
  useEffect(() => {
    if (afterPayment && !cleared && order && order.status !== "AWAITING_PAYMENT") {
      clearCart();
      setCleared(true);
    }
  }, [afterPayment, cleared, order, clearCart]);

  // While confirming, a quiet lookup that finds nothing means Stripe said no and the order was dropped.
  useEffect(() => {
    if (!confirming || !order) return;
    const id = setInterval(async () => {
      if (!(await trackOrder(business.id, order.code).catch(() => order))) {
        setOrder(null);
        setState("missing");
      }
    }, PAYING_REFRESH_MS);
    return () => clearInterval(id);
  }, [confirming, order, business.id]);

  const step = order ? trackStep(order.status) : 0;
  const h = order && headline(order);

  return (
    <div className="mx-auto grid max-w-7xl gap-10 px-5 pt-12 sm:px-8 lg:grid-cols-12">
      <aside className="space-y-8 lg:col-span-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            look(input);
          }}
        >
          <label className="block">
            <span className={fieldLabel}>Your order code</span>
            <input
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                if (state === "missing") setState("idle");
              }}
              placeholder="e.g. 7F3A9C21B4"
              autoCapitalize="characters"
              spellCheck={false}
              aria-invalid={state === "missing"}
              aria-describedby="track-help"
              className={cn(underlineField, "font-mono uppercase tracking-wider")}
            />
          </label>
          <p id="track-help" className={cn("mt-2 text-sm", state === "missing" ? "text-destructive" : "text-muted-foreground")}>
            {state === "missing" && afterPayment
              ? "Payment didn't go through, so the order wasn't placed. Nothing was charged."
              : state === "missing"
              ? "We couldn't find that order. Check the code on your confirmation."
              : "It's on your order confirmation. Pasting the whole link works too."}
          </p>
          <button type="submit" disabled={state === "loading"} className={cn(inkButton, "mt-5 w-full")}>
            {state === "loading" ? <Busy>Looking…</Busy> : "Track order"}
          </button>
        </form>

        {recent.length > 0 && (
          <div>
            <p className={fieldLabel}>Ordered from this device</p>
            <ul className="mt-2 divide-y divide-foreground/10 border-y border-foreground/10">
              {recent.map((r) => (
                <li key={r.code}>
                  <button
                    type="button"
                    onClick={() => {
                      setInput(r.code);
                      look(r.code);
                    }}
                    aria-current={order?.code === r.code ? "true" : undefined}
                    className="flex min-h-[48px] w-full items-center justify-between gap-3 py-2 text-left text-sm hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-[current]:font-semibold"
                  >
                    <span className="font-mono tracking-wider">{r.code}</span>
                    <span className="text-muted-foreground">
                      {new Date(r.at).toLocaleDateString([], { day: "numeric", month: "short" })} · {time(r.at)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </aside>

      <section aria-live="polite" className="lg:col-span-8">
        {!order || !h ? (
          <div className="flex min-h-[18rem] flex-col items-center justify-center rounded-[2rem] border border-dashed border-foreground/15 p-10 text-center">
            <p className="font-display text-3xl">Nothing to show yet.</p>
            <p className="mt-2 max-w-sm text-muted-foreground">Enter your order code and we&apos;ll show you where it&apos;s at, live.</p>
          </div>
        ) : (
          <div className="rounded-[2rem] border border-foreground/10 bg-card">
            <div className="p-7 sm:p-10">
              <p className="text-[0.65rem] font-semibold uppercase tracking-[0.3em] text-muted-foreground">
                Order <span className="font-mono">{order.code}</span> · placed {time(order.createdAt)}
              </p>
              <h2 className={cn("mt-3 font-display text-5xl leading-tight", order.status === "CANCELLED" && "text-destructive")}>
                {h.title}
              </h2>
              <p className="mt-2 text-lg text-muted-foreground">{h.detail}</p>

              {order.status === "CANCELLED" ? (
                business.phone && (
                  <a href={`tel:${business.phone}`} className={cn(inkButton, "mt-6")}>
                    <Phone className="h-4 w-4" aria-hidden />
                    Call the restaurant
                  </a>
                )
              ) : (
                <ol className="mt-8 grid grid-cols-5 gap-1.5 sm:gap-2" aria-label="Order progress">
                  {STEPS.map((s, i) => (
                    <li key={s} aria-current={i === step ? "step" : undefined} className="space-y-2">
                      <span
                        className={cn(
                          "block h-1.5 rounded-full",
                          i < step ? "bg-primary" : i === step ? "bg-primary motion-safe:animate-pulse" : "bg-foreground/10"
                        )}
                        aria-hidden
                      />
                      <span className={cn("block text-[0.68rem] tracking-tight sm:text-sm sm:tracking-normal", i <= step ? "font-semibold text-foreground" : "text-muted-foreground")}>
                        {s}
                        <span className="sr-only">{i < step ? " (done)" : i === step ? " (now)" : ""}</span>
                      </span>
                    </li>
                  ))}
                </ol>
              )}

              <div className="mt-8 flex flex-wrap gap-2">
                <CopyButton text={order.code} label="Copy code" icon={Copy} />
                <CopyButton text={`${origin}${trackUrl(base, order.code)}`} label="Copy link" icon={Link2} />
              </div>
            </div>

            <div className="rounded-b-[2rem] bg-night p-7 text-night-foreground sm:p-10">
              <p className="text-sm text-night-muted">
                {order.firstName && `For ${order.firstName} · `}
                {order.orderType === "DINE_IN" ? order.tableName ?? "Dine in" : order.orderType === "TAKEAWAY" ? "Pickup" : "Delivery"}
              </p>
              <ul className="mt-4 space-y-2">
                {order.items.map((i) => (
                  <li key={i.id} className="flex gap-3 text-lg">
                    <span className="w-8 shrink-0 tabular-nums text-night-muted">{i.quantity}×</span>
                    <span>
                      {i.title}
                      {i.detail && <span className="block text-sm text-night-muted">{i.detail}</span>}
                    </span>
                  </li>
                ))}
              </ul>
              {order.discount > 0 && (
                <p className="mt-6 flex items-end gap-3 text-sm text-night-accent">
                  <span>Discount{order.discountLabel ? ` (${order.discountLabel})` : ""}</span>
                  <span className="mb-1 h-px flex-1 border-b border-dotted border-night-foreground/25" aria-hidden />
                  <span className="tabular-nums">−{money(order.discount)}</span>
                </p>
              )}
              <div className={order.discount > 0 ? "mt-2 flex items-end gap-3" : "mt-6 flex items-end gap-3"}>
                <span className="font-display text-2xl">Total</span>
                <span className="mb-2 h-px flex-1 border-b border-dotted border-night-foreground/25" aria-hidden />
                <span className="font-display text-4xl font-semibold tabular-nums">{money(order.total)}</span>
              </div>
              <p className="mt-2 text-right text-sm text-night-muted">{order.payment}</p>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
