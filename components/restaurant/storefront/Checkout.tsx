"use client";

import React, { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { cn } from "@restura/lib/utils";
import { useCart } from "@restura/components/restaurant/CartProvider";
import Link from "next/link";
import { Check, Copy } from "lucide-react";
import { orderCode } from "@restura/lib/orders/kitchen";
import { fieldLabel, inkButton, underlineField } from "./styles";
import { rememberOrder, trackUrl } from "./recentOrders";

type OrderType = "DINE_IN" | "TAKEAWAY" | "DELIVERY";

const TYPES: { value: OrderType; label: string }[] = [
  { value: "DINE_IN", label: "Dine in" },
  { value: "TAKEAWAY", label: "Pickup" },
  { value: "DELIVERY", label: "Delivery" },
];

const DELIVERY_FEE = 10; // same flat fee the old checkout charged
const money = (n: number) => `$${n.toFixed(2)}`;

/** The order as a paper receipt: line items, how you want it, who you are, total. */
export default function Checkout({
  business,
  base,
  tables,
  presetTable,
}: {
  business: { id: string; name: string | null; acceptingOrders: boolean };
  base: string;
  tables: { id: string; name: string }[];
  presetTable: string | null;
}) {
  const { cart, updateQuantity, clearCart, getTotal } = useCart();
  const [type, setType] = useState<OrderType>("DINE_IN");
  const [form, setForm] = useState({ name: "", phone: "", email: "", address: "", notes: "" });
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  const [tableId, setTableId] = useState(presetTable ?? "");
  const [copied, setCopied] = useState(false);
  const [placed, setPlaced] = useState<{ number: string | null; total: number } | null>(null);

  const subtotal = getTotal();
  const fee = type === "DELIVERY" ? DELIVERY_FEE : 0;
  const total = subtotal + fee;
  const empty = cart.length === 0;

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (empty) return;
    setStatus("sending");
    setError(null);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessId: business.id,
          orderType: type,
          customerName: form.name,
          customerEmail: form.email,
          customerPhone: form.phone,
          deliveryAddress: type === "DELIVERY" ? form.address : "",
          deliveryInstructions: form.notes,
          tableId: type === "DINE_IN" ? tableId || null : null,
          items: cart.map((i) => ({ menuId: i.id, quantity: i.quantity, price: i.price })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "We couldn't place that order.");
      const code = data.order?.orderNumber ? orderCode(String(data.order.orderNumber)) : null;
      if (code) rememberOrder(business.id, code);
      setPlaced({ number: code, total });
      setStatus("done");
      clearCart();
    } catch (err) {
      setError(`${(err as Error).message} Please try again.`);
      setStatus("idle");
    }
  };

  if (status === "done" && placed) {
    return (
      <div className="rounded-[2rem] border border-foreground/10 bg-card p-8 sm:p-10" aria-live="polite">
        <div className="flex h-28 w-28 -rotate-12 flex-col items-center justify-center rounded-full border-2 border-primary text-primary motion-safe:animate-in motion-safe:zoom-in-150 motion-safe:fade-in motion-safe:duration-300">
          <span className="text-[0.6rem] font-bold uppercase tracking-[0.2em]">Order placed</span>
          <Check className="mt-1 h-7 w-7" aria-hidden />
        </div>
        <p className="mt-8 font-display text-4xl leading-tight">
          It&apos;s with <span className="italic text-primary">the kitchen.</span>
        </p>
        <p className="mt-3 text-muted-foreground">
          {money(placed.total)} · The restaurant accepts it next. Keep your code to follow along.
        </p>
        {placed.number && (
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link href={trackUrl(base, placed.number)} className={inkButton}>
              Track this order
            </Link>
            <button
              type="button"
              onClick={() =>
                navigator.clipboard?.writeText(placed.number ?? "").then(() => {
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                })
              }
              className="inline-flex h-12 items-center gap-2 rounded-full border border-foreground/15 px-5 text-sm font-semibold transition-colors hover:bg-foreground/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {copied ? <Check className="h-4 w-4 text-primary" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
              <span aria-live="polite">{copied ? "Copied" : `Copy code ${placed.number}`}</span>
            </button>
          </div>
        )}
        <button
          type="button"
          onClick={() => {
            setStatus("idle");
            setPlaced(null);
          }}
          className="mt-6 text-sm font-semibold underline underline-offset-4 hover:text-primary"
        >
          Start a new order
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="rounded-[2rem] border border-foreground/10 bg-card">
      {/* receipt head */}
      <div className="p-7 sm:p-8">
        <p className="text-[0.65rem] font-semibold uppercase tracking-[0.3em] text-muted-foreground">Your order</p>
        <p className="mt-1 font-display text-3xl font-semibold">{business.name}</p>

        {empty ? (
          <p className="mt-8 border-t border-dashed border-foreground/20 pt-8 font-display text-xl italic text-muted-foreground">
            Nothing here yet. Add a dish from the menu.
          </p>
        ) : (
          <ul className="mt-6 divide-y divide-dashed divide-foreground/15 border-y border-dashed border-foreground/15">
            {cart.map((item) => (
              <li key={item.id} className="flex items-center gap-3 py-4">
                <div className="flex h-9 items-center rounded-full border border-foreground/15">
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.id, item.quantity - 1)}
                    aria-label={`Remove one ${item.name}`}
                    className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-muted"
                  >
                    <Minus className="h-3.5 w-3.5" aria-hidden />
                  </button>
                  <span className="w-5 text-center text-sm font-bold tabular-nums">{item.quantity}</span>
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.id, item.quantity + 1)}
                    aria-label={`Add one more ${item.name}`}
                    className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-muted"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden />
                  </button>
                </div>
                <span className="min-w-0 flex-1 truncate font-medium">{item.name}</span>
                <span className="font-display text-lg tabular-nums">{money(item.price * item.quantity)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* how */}
      <div className="border-t border-foreground/10 p-7 sm:p-8">
        <p className={fieldLabel} id="order-type">
          How would you like it?
        </p>
        <div role="group" aria-labelledby="order-type" className="mt-3 grid grid-cols-3 rounded-full border border-foreground/15 p-1">
          {TYPES.map((t) => (
            <button
              key={t.value}
              type="button"
              aria-pressed={type === t.value}
              onClick={() => setType(t.value)}
              className={cn(
                "h-10 rounded-full text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                type === t.value ? "bg-foreground font-semibold text-background" : "hover:bg-foreground/5",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="mt-6 space-y-5">
          <label className="block">
            <span className={fieldLabel}>Name</span>
            <input required autoComplete="name" value={form.name} onChange={set("name")} className={underlineField} />
          </label>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            <label className="block">
              <span className={fieldLabel}>Phone</span>
              <input required type="tel" autoComplete="tel" value={form.phone} onChange={set("phone")} className={underlineField} />
            </label>
            <label className="block">
              <span className={fieldLabel}>Email</span>
              <input required type="email" autoComplete="email" value={form.email} onChange={set("email")} className={underlineField} />
            </label>
          </div>
          {type === "DINE_IN" && tables.length > 0 && (
            <label className="block">
              <span className={fieldLabel}>Your table</span>
              <select
                required
                value={tableId}
                onChange={(e) => setTableId(e.target.value)}
                className={cn(underlineField, "cursor-pointer", !tableId && "text-foreground/40")}
              >
                <option value="" disabled>
                  Choose your table
                </option>
                {tables.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          {type === "DELIVERY" && (
            <label className="block">
              <span className={fieldLabel}>Delivery address</span>
              <input required autoComplete="street-address" value={form.address} onChange={set("address")} className={underlineField} />
            </label>
          )}
          {type !== "DINE_IN" && (
            <label className="block">
              <span className={fieldLabel}>{type === "DELIVERY" ? "Delivery" : "Pickup"} notes (optional)</span>
              <input
                value={form.notes}
                onChange={set("notes")}
                placeholder={type === "DELIVERY" ? "Gate code, buzzer, leave at door…" : "Rough pickup time…"}
                className={underlineField}
              />
            </label>
          )}
        </div>
      </div>

      {/* totals */}
      <div className="rounded-b-[2rem] bg-night p-7 text-night-foreground sm:p-8">
        <dl className="space-y-2 text-sm">
          <div className="flex items-end gap-3">
            <dt className="text-night-muted">Subtotal</dt>
            <span className="mb-1 h-px flex-1 border-b border-dotted border-night-foreground/25" aria-hidden />
            <dd className="tabular-nums">{money(subtotal)}</dd>
          </div>
          {type === "DELIVERY" && (
            <div className="flex items-end gap-3">
              <dt className="text-night-muted">Delivery</dt>
              <span className="mb-1 h-px flex-1 border-b border-dotted border-night-foreground/25" aria-hidden />
              <dd className="tabular-nums">{money(fee)}</dd>
            </div>
          )}
          <div className="flex items-end gap-3 pt-3">
            <dt className="font-display text-2xl">Total</dt>
            <span className="mb-2 h-px flex-1 border-b border-dotted border-night-foreground/25" aria-hidden />
            <dd className="font-display text-4xl font-semibold tabular-nums">{money(total)}</dd>
          </div>
        </dl>
        <button
          type="submit"
          disabled={empty || status === "sending" || !business.acceptingOrders}
          className="mt-6 h-14 w-full rounded-full bg-night-accent text-sm font-semibold text-night transition-colors hover:bg-night-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-night-accent focus-visible:ring-offset-2 focus-visible:ring-offset-night disabled:cursor-not-allowed disabled:opacity-50"
        >
          {!business.acceptingOrders
            ? "Not taking orders right now"
            : status === "sending"
              ? "Placing order…"
              : empty
                ? "Add a dish to order"
                : `Place order · ${money(total)}`}
        </button>
        {!business.acceptingOrders && (
          <p className="mt-4 text-sm text-night-muted">The kitchen has paused online orders for now. Please check back soon.</p>
        )}
        {error && (
          <p role="alert" className="mt-4 text-sm text-night-accent">
            {error}
          </p>
        )}
      </div>
    </form>
  );
}
