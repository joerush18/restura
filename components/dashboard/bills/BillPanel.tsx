"use client";

import { useAccess } from "@restura/components/dashboard/team/AccessProvider";

import { useCallback, useEffect, useState } from "react";
import { Banknote, ChefHat, CreditCard, Printer, Receipt } from "lucide-react";
import { Button } from "@restura/components/ui/button";
import { Input } from "@restura/components/ui/input";
import Busy from "@restura/components/custom/Busy";
import { cn } from "@restura/lib/utils";
import { showErrorToast, showSuccessToast } from "@restura/lib/utils/toast-utils";
import { dealsForBill, settle } from "@restura/actions/counter/action";
import { getReceiptHeader } from "@restura/actions/live/action";
import { orderCode } from "@restura/lib/orders/kitchen";
import { updateOrderStatus } from "@restura/actions/order/action";
import type { BillDealOption } from "@restura/lib/deals/rules";
import type { BillView } from "@restura/services/bill.service";
import { receiptLines, unserved } from "@restura/lib/bills/rules";

const money = (n: number) => `$${n.toFixed(2)}`;
const time = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
const STATUS: Record<string, { word: string; chip: string }> = {
  PENDING: { word: "New", chip: "bg-warning/15 text-foreground" },
  CONFIRMED: { word: "Accepted", chip: "bg-muted text-foreground" },
  PREPARING: { word: "Cooking", chip: "bg-warning/15 text-foreground" },
  READY: { word: "Ready to serve", chip: "bg-primary/15 text-primary" },
  DELIVERED: { word: "Served", chip: "bg-primary/15 text-primary" },
};

/** The same dish with the same choices across rounds becomes one line on the final bill. */
/** The paper slip, styled like the order receipt; Print bill prints only this (app/globals.css). */
function BillSlip({
  bill,
  header,
  deal,
  due,
}: {
  bill: BillView;
  header: Awaited<ReturnType<typeof getReceiptHeader>>;
  deal: { label: string; amount: number } | null;
  due: number;
}) {
  const lines = receiptLines(bill.rounds);
  const count = lines.reduce((n, l) => n + l.quantity, 0);
  const paid = bill.status === "PAID";
  const subtotal = paid ? Math.round((bill.total + bill.discount) * 100) / 100 : bill.total;
  const when = new Date(bill.paidAt ?? Date.now()).toLocaleString(undefined, { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
  const codes = bill.rounds.map((r) => `#${orderCode(r.orderNumber) ?? r.orderNumber}`);
  return (
    <article className="print-receipt receipt-edge relative bg-card px-5 pb-8 pt-5 font-mono text-[13px] leading-relaxed text-foreground shadow-elevated">
      <header className="text-center">
        <p className="text-base font-bold uppercase tracking-[0.2em]">{header?.name ?? "Bill"}</p>
        {header?.address && <p className="text-muted-foreground">{header.address}</p>}
        {header?.phone && <p className="text-muted-foreground">{header.phone}</p>}
      </header>

      <hr className="my-3 border-dashed border-foreground/30" />

      <dl className="space-y-0.5">
        {[
          ["Table", bill.label],
          ["Date", when],
          [codes.length === 1 ? "Order" : "Orders", codes.join(" ")],
          ["Status", paid ? `Paid · ${bill.method === "CASH" ? "cash" : "card"}` : "Not paid yet"],
        ].map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4">
            <dt className="shrink-0 uppercase text-muted-foreground">{k}</dt>
            <dd className="min-w-0 break-words text-right font-semibold">{v}</dd>
          </div>
        ))}
      </dl>

      <hr className="my-3 border-dashed border-foreground/30" />

      <ul className="space-y-1.5" aria-label="Items">
        {lines.map((l) => (
          <li key={`${l.title}|${l.detail}`}>
            <div className="flex gap-3">
              <span className="w-6 shrink-0 tabular-nums">{l.quantity}</span>
              <span className="min-w-0 flex-1 font-semibold uppercase">{l.title}</span>
              <span className="tabular-nums">{money(l.total)}</span>
            </div>
            {(l.detail || l.quantity > 1) && (
              <div className="pl-9 text-muted-foreground">
                {l.detail && <p>{l.detail}</p>}
                {l.quantity > 1 && <p>@ {money(l.total / l.quantity)} each</p>}
              </div>
            )}
          </li>
        ))}
      </ul>

      <hr className="my-3 border-dashed border-foreground/30" />

      <dl className="space-y-0.5">
        <div className="flex justify-between">
          <dt>
            Subtotal ({count} {count === 1 ? "item" : "items"})
          </dt>
          <dd className="tabular-nums">{money(subtotal)}</dd>
        </div>
        {deal && deal.amount > 0 && (
          <div className="flex justify-between gap-3">
            <dt className="truncate">Discount ({deal.label})</dt>
            <dd className="tabular-nums">−{money(deal.amount)}</dd>
          </div>
        )}
      </dl>
      <div className="mt-2 flex justify-between border-y-2 border-double border-foreground/60 py-2 text-base font-bold">
        <span>TOTAL</span>
        <span className="tabular-nums">{money(due)}</span>
      </div>

      <p className="mt-4 text-center text-muted-foreground">{paid ? "Paid with thanks" : "Thank you for dining with us"}</p>
    </article>
  );
}

/** A table's bill: the orders and their status, then Generate bill → print and take cash or card. */
export default function BillPanel({ bill, onSettled }: { bill: BillView; onSettled?: () => void }) {
  const access = useAccess();
  const [busy, setBusy] = useState<"CASH" | "CARD" | null>(null);
  const [generated, setGenerated] = useState(false);
  const pending = unserved(bill.rounds);
  const waiting = pending.length;
  // Deals come off when the bill is paid: the best one is picked, staff can change it or type a code.
  const [deals, setDeals] = useState<BillDealOption[] | null>(null);
  const [dealId, setDealId] = useState<string>("");
  const [code, setCode] = useState("");
  const [usedCode, setUsedCode] = useState<string | null>(null);
  const [codeMessage, setCodeMessage] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [header, setHeader] = useState<Awaited<ReturnType<typeof getReceiptHeader>>>(null);
  useEffect(() => {
    if (!generated && bill.status !== "PAID") return;
    getReceiptHeader(bill.businessId)
      .then(setHeader)
      .catch(() => {}); // the slip still works without the restaurant's name
  }, [generated, bill.status, bill.businessId]);

  const loadDeals = useCallback(
    async (c: string | null) => {
      setChecking(true);
      try {
        const r = await dealsForBill(bill.id, c);
        setDeals(r.options);
        setCodeMessage(r.codeMessage);
        const coded = c ? r.options.find((o) => o.isCode) : undefined;
        if (coded) setUsedCode(c);
        setDealId((cur) => (coded ? coded.dealId : r.options.some((o) => o.dealId === cur) ? cur : r.options[0]?.dealId ?? ""));
      } catch {
        setDeals([]);
      } finally {
        setChecking(false);
      }
    },
    [bill.id]
  );
  // A new order while the bill is up: back to the orders until it's served too.
  useEffect(() => {
    if (waiting > 0) setGenerated(false);
  }, [waiting]);
  useEffect(() => {
    if (generated && bill.status === "OPEN") loadDeals(null);
  }, [generated, bill.status, bill.total, loadDeals]);
  const deal = deals?.find((d) => d.dealId === dealId) ?? null;
  const due = Math.max(0, Math.round((bill.total - (deal?.amount ?? 0)) * 100) / 100);

  const [serving, setServing] = useState<string | null>(null);
  const serve = async (orderId: string) => {
    setServing(orderId);
    try {
      await updateOrderStatus(orderId, "DELIVERED");
      onSettled?.(); // reload the bill and the floor
    } catch {
      showErrorToast("Couldn't mark it served", "Please try again.");
    } finally {
      setServing(null);
    }
  };

  const pay = async (method: "CASH" | "CARD") => {
    setBusy(method);
    try {
      const r = await settle(bill.id, method, deal ? { dealId: deal.dealId, code: deal.isCode ? usedCode : null } : null);
      if (r.ok) showSuccessToast("Bill paid", `${bill.label} paid ${money(due)} by ${method === "CASH" ? "cash" : "card"}.`);
      else showErrorToast("Not paid yet", r.message);
      if (!r.ok && deals) loadDeals(usedCode);
      onSettled?.();
    } catch {
      showErrorToast("Couldn't take the payment", "Please try again.");
    } finally {
      setBusy(null);
    }
  };

  if (generated && bill.status === "OPEN")
    return (
      <div className="space-y-4">
        <div className="flex items-baseline justify-between gap-3">
          <p className="font-semibold">Bill · {bill.label}</p>
          <button type="button" onClick={() => setGenerated(false)} className="text-sm text-muted-foreground hover:text-foreground">
            Back to orders
          </button>
        </div>
        <BillSlip bill={bill} header={header} deal={deal} due={due} />
        <div className="space-y-4 rounded-2xl border border-border p-4">
        <div className="space-y-2">
          <label htmlFor={`deal-${bill.id}`} className="text-sm font-semibold">
            Deal
          </label>
          <select
            id={`deal-${bill.id}`}
            value={dealId}
            disabled={!deals || checking}
            onChange={(e) => setDealId(e.target.value)}
            className="h-11 w-full rounded-full border border-border bg-background px-4 text-sm disabled:opacity-60"
          >
            <option value="">{deals === null ? "Checking deals…" : deals.length ? "No deal" : "No deals apply"}</option>
            {deals?.map((d) => (
              <option key={d.dealId} value={d.dealId}>
                {d.label} · −{money(d.amount)}
              </option>
            ))}
          </select>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (code.trim()) loadDeals(code.trim());
            }}
          >
            <Input aria-label="Deal code" placeholder="Have a code?" value={code} maxLength={40} onChange={(e) => setCode(e.target.value.toUpperCase())} className="h-10 rounded-full" />
            <Button type="submit" variant="outline" className="h-10 shrink-0 rounded-full" disabled={!code.trim() || checking}>
              {checking && code.trim() ? <Busy>Checking…</Busy> : "Apply"}
            </Button>
          </form>
          {codeMessage && (
            <p role="status" className="text-xs text-muted-foreground">
              {codeMessage}
            </p>
          )}
        </div>
        <div className="flex items-baseline justify-between border-t border-border pt-3">
          <span className="font-semibold">To pay</span>
          <span className="text-2xl font-bold tabular-nums">{money(due)}</span>
        </div>
        <Button variant="outline" className="w-full rounded-full" onClick={() => window.print()}>
          <Printer className="mr-2 h-4 w-4" aria-hidden />
          Print bill
        </Button>
        <div className="grid grid-cols-2 gap-2">
          <Button className="h-11 rounded-full" disabled={!!busy || checking} onClick={() => pay("CASH")}>
            {busy === "CASH" ? <Busy>Taking payment…</Busy> : (<><Banknote className="mr-2 h-4 w-4" aria-hidden />Paid cash</>)}
          </Button>
          <Button variant="outline" className="h-11 rounded-full" disabled={!!busy || checking} onClick={() => pay("CARD")}>
            {busy === "CARD" ? <Busy>Taking payment…</Busy> : (<><CreditCard className="mr-2 h-4 w-4" aria-hidden />Paid card</>)}
          </Button>
        </div>
        </div>
      </div>
    );

  return (
    <div className="space-y-3 rounded-2xl border border-border p-4">
      <div className="flex items-baseline justify-between gap-3">
        <p className="font-semibold">Orders</p>
        <p className="text-sm text-muted-foreground">
          {bill.rounds.length} {bill.rounds.length === 1 ? "order" : "orders"}
        </p>
      </div>
      {bill.rounds.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nothing ordered yet.</p>
      ) : (
        <ol className="space-y-2">
          {bill.rounds.map((r) => {
            const st = STATUS[r.status] ?? { word: r.status, chip: "bg-muted" };
            return (
              <li key={r.id} className="rounded-xl bg-muted/40 p-3 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2">
                    <span className="text-muted-foreground">{time(r.createdAt)}</span>
                    <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", st.chip)}>{st.word}</span>
                  </span>
                  <span className="flex items-center gap-2">
                    {r.status !== "DELIVERED" && bill.status === "OPEN" && access.has("orders.status") && (
                      <Button size="sm" variant="outline" className="h-8 rounded-full bg-background px-3 text-xs" disabled={serving === r.id} onClick={() => serve(r.id)}>
                        {serving === r.id ? <Busy>Saving…</Busy> : "Mark served"}
                      </Button>
                    )}
                    <span className="tabular-nums">{money(r.total)}</span>
                  </span>
                </div>
                <ul className="mt-1.5 space-y-0.5">
                  {r.items.map((i) => (
                    <li key={i.id}>
                      {i.quantity}× {i.title}
                      {(i.combo || i.detail) && <span className="text-muted-foreground"> ({[i.combo, i.detail].filter(Boolean).join(" · ")})</span>}
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ol>
      )}
      <div className="flex items-baseline justify-between border-t border-border pt-3">
        <span className="font-semibold">So far</span>
        <span className="text-xl font-bold tabular-nums">{money(bill.total)}</span>
      </div>
      {bill.status === "PAID" ? (
        <p className="text-sm text-muted-foreground">
          {bill.discount > 0 && `${bill.dealLabel ?? "Deal"} −${money(bill.discount)} · `}
          Paid · {bill.method === "CASH" ? "cash" : "card"}
          {bill.paidAt ? `, ${time(bill.paidAt)}` : ""}
        </p>
      ) : (
        <>
          {waiting > 0 ? (
            // The bill comes after the food: say what's still in the kitchen instead.
            <div role="status" className="flex gap-3 rounded-2xl border border-warning/30 bg-warning/10 p-4">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-warning/20">
                <ChefHat className="h-4 w-4" aria-hidden />
              </span>
              <div className="min-w-0 text-sm">
                <p className="font-semibold">The bill is ready once everything is served</p>
                <p className="mt-0.5 text-muted-foreground">
                  {waiting === 1 ? "1 order is" : `${waiting} orders are`} still{" "}
                  {Array.from(new Set(pending.map((r) => (STATUS[r.status]?.word ?? "in progress").toLowerCase()))).join(" or ")}. Mark{" "}
                  {waiting === 1 ? "it" : "each"} served once it&apos;s at the table.
                </p>
              </div>
            </div>
          ) : !access.has("bills.pay") ? null : (
            <Button className="h-11 w-full rounded-full" disabled={bill.total <= 0} onClick={() => setGenerated(true)}>
              <Receipt className="mr-2 h-4 w-4" aria-hidden />
              Generate bill
            </Button>
          )}
        </>
      )}
    </div>
  );
}
