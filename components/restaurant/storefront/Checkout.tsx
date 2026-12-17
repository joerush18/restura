"use client";

import React, { useEffect, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { cn } from "@restura/lib/utils";
import { useCart } from "@restura/components/restaurant/CartProvider";
import Link from "next/link";
import { ArrowRight, BadgePercent, Check, Copy, Gift, X } from "lucide-react";
import { codeKey } from "./club/api";
import { useQuote } from "./useQuote";
import { orderCode } from "@restura/lib/orders/kitchen";
import { fieldLabel, inkButton, underlineField } from "./styles";
import { rememberOrder, trackUrl } from "./recentOrders";
import Busy from "@restura/components/custom/Busy";
import { DELIVERY_FEE } from "@restura/lib/orders/price";

/** The guest assistant's chat id, when it added something to this basket (see chat/ChatButton). */
function chatHelped(businessId: string): string | null {
  try {
    return sessionStorage.getItem(`restura-chat-added:${businessId}`) ? localStorage.getItem(`restura-chat:${businessId}`) : null;
  } catch {
    return null;
  }
}
function forgetChatHelp(businessId: string) {
  try {
    sessionStorage.removeItem(`restura-chat-added:${businessId}`);
  } catch {
    /* ignore */
  }
}

type OrderType = "DINE_IN" | "TAKEAWAY" | "DELIVERY";

const TYPES: { value: OrderType; label: string }[] = [
  { value: "DINE_IN", label: "Dine in" },
  { value: "TAKEAWAY", label: "Pickup" },
  { value: "DELIVERY", label: "Delivery" },
];

const money = (n: number) => `$${n.toFixed(2)}`;

/** The restaurant's club at checkout: a join link, or the signed-in member and their unused rewards. */
export type ClubCheckout = { joinUrl: string; member: { email: string; name: string | null } | null; rewards: { code: string; text: string }[] };

/** The order as a paper receipt: line items, how you want it, who you are, total. */
export default function Checkout({
  business,
  base,
  tables,
  presetTable,
  dealsOn = false,
  club = null,
  dineIn = true,
}: {
  club?: ClubCheckout | null;
  /** Offer "Dine in": only from a table's QR code. */
  dineIn?: boolean;
  /** stripeReady: can pay online now. Pickup and delivery always do; table guests may pay at the counter. */
  business: { id: string; name: string | null; acceptingOrders: boolean; stripeReady: boolean; payments: boolean };
  /** The restaurant can run deals (Pro): ask the server for the price with the best deal. */
  dealsOn?: boolean;
  base: string;
  tables: { id: string; name: string }[];
  presetTable: string | null;
}) {
  const { cart, updateQuantity, clearCart, getTotal } = useCart();
  // A table QR link means they're sitting down; otherwise most online orders are pickups.
  const [type, setType] = useState<OrderType>(presetTable && dineIn ? "DINE_IN" : "TAKEAWAY");
  const types = dineIn ? TYPES : TYPES.filter((t) => t.value !== "DINE_IN");
  const [form, setForm] = useState({ name: "", phone: "", email: "", address: "", notes: "" });
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  const [tableId, setTableId] = useState(presetTable ?? "");
  const [copied, setCopied] = useState(false);
  const [placed, setPlaced] = useState<{ number: string | null; total: number } | null>(null);
  const [paying, setPaying] = useState(false);

  const [code, setCode] = useState("");
  const [codeDraft, setCodeDraft] = useState("");
  const [codeOpen, setCodeOpen] = useState(false);
  const { quote } = useQuote({ businessId: business.id, orderType: type, cart, code, email: form.email, phone: form.phone, enabled: dealsOn });

  const subtotal = getTotal();
  const fee = type === "DELIVERY" ? DELIVERY_FEE : 0;
  // The server's numbers once they arrive; the basket's own until then.
  const discount = quote?.discount ?? 0;
  const total = quote ? quote.total : subtotal + fee;
  const empty = cart.length === 0;
  // Signed-in members get their details filled in; "Use now" on the club page hands over a code.
  useEffect(() => {
    if (club?.member) setForm((f) => ({ ...f, name: f.name || club.member!.name || "", email: f.email || club.member!.email }));
    try {
      const handed = sessionStorage.getItem(codeKey(business.id));
      if (handed && dealsOn) {
        setCode(handed);
        setCodeDraft(handed);
        sessionStorage.removeItem(codeKey(business.id));
      }
    } catch {
      /* storage blocked */
    }
  }, [club?.member, business.id, dealsOn]);

  const applyCode = () => {
    setCode(codeDraft.trim());
    if (!codeDraft.trim()) setCodeOpen(false);
  };

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [k]: e.target.value });

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (empty) return;
    // Which button was pressed: table guests can choose "Pay at the counter".
    const payAtCounter = type === "DINE_IN" && (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "counter";
    setPaying(!payAtCounter && total > 0);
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
          code: code || null,
          payAtCounter,
          items: cart.map((i) => ({ menuId: i.menuId, quantity: i.quantity, options: i.options, note: i.note })),
          chatId: chatHelped(business.id),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "We couldn't place that order.");
      forgetChatHelp(business.id);
      const track = data.order?.orderNumber ? orderCode(String(data.order.orderNumber)) : null;
      if (track) rememberOrder(business.id, track);
      // Paying now: off to Stripe. The cart stays until the tracker sees the payment.
      if (typeof data.checkoutUrl === "string") {
        window.location.href = data.checkoutUrl;
        return;
      }
      setPlaced({ number: track, total: typeof data.order?.total === "number" ? data.order.total : total });
      setCode("");
      setCodeDraft("");
      setCodeOpen(false);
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
                    aria-label={`Remove one ${item.name}${item.optionLabel ? `, ${item.optionLabel}` : ""}`}
                    className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-muted"
                  >
                    <Minus className="h-3.5 w-3.5" aria-hidden />
                  </button>
                  <span className="w-5 text-center text-sm font-bold tabular-nums">{item.quantity}</span>
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.id, item.quantity + 1)}
                    aria-label={`Add one more ${item.name}${item.optionLabel ? `, ${item.optionLabel}` : ""}`}
                    className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-muted"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden />
                  </button>
                </div>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{item.name}</span>
                  {item.optionLabel && <span className="block text-xs text-muted-foreground">{item.optionLabel}</span>}
                </span>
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
        <div role="group" aria-labelledby="order-type" className={cn("mt-3 grid rounded-full border border-foreground/15 p-1", types.length === 3 ? "grid-cols-3" : "grid-cols-2")}>
          {types.map((t) => (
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
              <span className={fieldLabel}>Your table (optional)</span>
              <select
                value={tableId}
                onChange={(e) => setTableId(e.target.value)}
                className={cn(underlineField, "cursor-pointer", !tableId && "text-foreground/40")}
              >
                <option value="">Not sure — staff will seat me</option>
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

      {/* the club: join link, or the member's rewards */}
      {club && !club.member && (
        <Link href={club.joinUrl} className="group flex items-center gap-3 border-t border-foreground/10 px-7 py-5 text-sm transition-colors hover:bg-foreground/[0.03] sm:px-8">
          <Gift className="h-5 w-5 shrink-0 text-primary" aria-hidden />
          <span className="min-w-0 flex-1">
            <span className="font-semibold">Join {business.name || "our"}&apos;s club</span>
            <span className="text-muted-foreground"> · member deals and rewards. Optional.</span>
          </span>
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
        </Link>
      )}
      {dealsOn && !empty && club?.member && club.rewards.length > 0 && !code && (
        <div className="border-t border-foreground/10 px-7 py-5 sm:px-8">
          <p className={fieldLabel}>Your rewards</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {club.rewards.map((r) => (
              <button
                key={r.code}
                type="button"
                onClick={() => {
                  setCode(r.code);
                  setCodeDraft(r.code);
                }}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-primary/30 bg-primary/5 px-4 text-sm font-medium text-primary transition-colors hover:bg-primary/10"
              >
                <Gift className="h-4 w-4" aria-hidden />
                Use <span className="first-letter:lowercase">{r.text}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* deal code */}
      {dealsOn && !empty && (
        <div className="border-t border-foreground/10 px-7 py-5 sm:px-8">
          {code && quote?.codeStatus === "applied" ? (
            <p className="flex items-center gap-2 text-sm">
              <BadgePercent className="h-4 w-4 text-primary" aria-hidden />
              <span className="rounded-full bg-primary/10 px-3 py-1 font-mono text-xs font-semibold tracking-wider text-primary">{code.toUpperCase()}</span>
              <span className="text-muted-foreground">applied</span>
              <button
                type="button"
                onClick={() => {
                  setCode("");
                  setCodeDraft("");
                }}
                aria-label="Remove code"
                className="ml-auto flex h-9 w-9 items-center justify-center rounded-full hover:bg-muted"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </p>
          ) : codeOpen ? (
            <div className="flex items-end gap-3">
              <label className="min-w-0 flex-1">
                <span className={fieldLabel}>Deal code</span>
                <input
                  value={codeDraft}
                  onChange={(e) => setCodeDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      applyCode();
                    }
                  }}
                  autoCapitalize="characters"
                  autoComplete="off"
                  maxLength={20}
                  className={cn(underlineField, "font-mono uppercase tracking-wider")}
                />
              </label>
              <button
                type="button"
                onClick={applyCode}
                className="h-10 rounded-full border border-foreground/15 px-5 text-sm font-semibold transition-colors hover:bg-foreground/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Apply
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => setCodeOpen(true)} className="text-sm font-semibold underline underline-offset-4 hover:text-primary">
              Have a deal code?
            </button>
          )}
          {code && quote && quote.codeStatus !== "applied" && quote.codeMessage && (
            <p role="status" className={cn("mt-2 text-sm", quote.codeStatus === "invalid" ? "text-destructive" : "text-muted-foreground")}>
              {quote.codeMessage}
            </p>
          )}
        </div>
      )}

      {/* totals */}
      <div className="rounded-b-[2rem] bg-night p-7 text-night-foreground sm:p-8">
        {!!quote?.nudges.length && (
          <ul className="mb-4 space-y-1 text-sm text-night-accent" aria-live="polite">
            {quote.nudges.map((n) => (
              <li key={n} className="flex items-center gap-2">
                <BadgePercent className="h-4 w-4 shrink-0" aria-hidden />
                {n}
              </li>
            ))}
          </ul>
        )}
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
          {discount > 0 && (
            <div className="flex items-end gap-3 text-night-accent">
              <dt>Discount{quote?.label ? ` (${quote.label})` : ""}</dt>
              <span className="mb-1 h-px flex-1 border-b border-dotted border-night-foreground/25" aria-hidden />
              <dd className="tabular-nums">−{money(discount)}</dd>
            </div>
          )}
          <div className="flex items-end gap-3 pt-3">
            <dt className="font-display text-2xl">Total</dt>
            <span className="mb-2 h-px flex-1 border-b border-dotted border-night-foreground/25" aria-hidden />
            <dd className="font-display text-4xl font-semibold tabular-nums">{money(total)}</dd>
          </div>
        </dl>
        {/* Payments switched off: one button, the guest pays in person. */}
        {!business.payments && (
          <button
            type="submit"
            value="counter"
            disabled={empty || status === "sending" || !business.acceptingOrders}
            className="mt-6 h-14 w-full rounded-full bg-night-accent text-sm font-semibold text-night transition-colors hover:bg-night-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-night-accent focus-visible:ring-offset-2 focus-visible:ring-offset-night disabled:cursor-not-allowed disabled:opacity-50"
          >
            {!business.acceptingOrders
              ? "Not taking orders right now"
              : status === "sending"
                ? <Busy>Placing order…</Busy>
                : empty
                  ? "Add a dish to order"
                  : `Place order · ${money(total)}`}
          </button>
        )}
        {/* Pickup and delivery are paid now; table guests choose. A fully discounted order has nothing to pay. */}
        {business.payments && (type !== "DINE_IN" || business.stripeReady) && (
          <button
            type="submit"
            value="now"
            disabled={empty || status === "sending" || !business.acceptingOrders}
            className="mt-6 h-14 w-full rounded-full bg-night-accent text-sm font-semibold text-night transition-colors hover:bg-night-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-night-accent focus-visible:ring-offset-2 focus-visible:ring-offset-night disabled:cursor-not-allowed disabled:opacity-50"
          >
            {!business.acceptingOrders
              ? "Not taking orders right now"
              : status === "sending" && (paying || type !== "DINE_IN")
                ? <Busy>{total > 0 ? "Opening payment…" : "Placing order…"}</Busy>
                : empty
                  ? "Add a dish to order"
                  : total > 0
                    ? `${type === "DINE_IN" ? "Pay now" : "Pay"} · ${money(total)}`
                    : "Place order"}
          </button>
        )}
        {business.payments && type === "DINE_IN" && total > 0 && (
          <button
            type="submit"
            value="counter"
            disabled={empty || status === "sending" || !business.acceptingOrders}
            className={cn(
              "h-14 w-full rounded-full text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-night-accent focus-visible:ring-offset-2 focus-visible:ring-offset-night disabled:cursor-not-allowed disabled:opacity-50",
              business.stripeReady ? "mt-3 border border-night-foreground/30 text-night-foreground hover:bg-night-foreground/10" : "mt-6 bg-night-accent text-night hover:bg-night-foreground",
            )}
          >
            {status === "sending" && !paying ? <Busy>Placing order…</Busy> : "Pay at the counter"}
          </button>
        )}
        {business.payments && type !== "DINE_IN" && business.acceptingOrders && !empty && total > 0 && (
          <p className="mt-3 text-center text-xs text-night-muted">Secure payment by Stripe: card, Apple Pay, Google Pay and more.</p>
        )}
        {!business.acceptingOrders && (
          <p className="mt-4 text-sm text-night-muted">Online ordering isn&apos;t open right now. Please check back soon.</p>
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
