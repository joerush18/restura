"use client";

import { useState } from "react";
import { BadgePercent, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@restura/components/ui/button";
import { Switch } from "@restura/components/ui/switch";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from "@restura/components/ui/alert-dialog";
import { cn } from "@restura/lib/utils";
import { showErrorToast, showSuccessToast } from "@restura/lib/utils/toast-utils";
import type { DealInput } from "@restura/lib/deals/input";
import { deleteDeal, getDealsPage, setDealActive, type DealRow, type DealsPage } from "@restura/actions/deals/action";
import DealForm, { EMPTY_DEAL } from "./DealForm";
import ComeBackCard from "./ComeBackCard";
import CombosCard from "./CombosCard";

const STATUS: Record<DealRow["status"], string> = {
  Live: "bg-success/10 text-success",
  Scheduled: "bg-highlight/10 text-highlight",
  Ended: "bg-muted text-muted-foreground",
  Paused: "bg-warning/10 text-warning",
};
const money = (n: number) => `$${n.toFixed(2)}`;

/** Quick starts for an empty page. */
const IDEAS: { label: string; deal: Partial<DealInput> }[] = [
  { label: "10% off with WELCOME10", deal: { name: "Welcome offer", kind: "PERCENT", value: 10, code: "WELCOME10", perGuest: 1 } },
  { label: "Free delivery over $40", deal: { name: "Free delivery over $40", kind: "FREE_DELIVERY", minSubtotal: 40 } },
  { label: "Buy 2 get 1 free", deal: { name: "Buy 2 get 1 free", kind: "BUY_X_GET_Y", buyQty: 2, getQty: 1, getPercent: 100 } },
  { label: "Weekday lunch 15% off", deal: { name: "Lunch special", kind: "PERCENT", value: 15, days: [1, 2, 3, 4, 5], startMinute: 720, endMinute: 900 } },
];

export default function DealsView({ businessId, initial }: { businessId: string; initial: DealsPage }) {
  const [page, setPage] = useState(initial);
  const [editing, setEditing] = useState<{ id: string | null; deal: DealInput; key: number } | null>(null);
  const [removing, setRemoving] = useState<DealRow | null>(null);

  const reload = async () => setPage(await getDealsPage(businessId));
  const open = (id: string | null, deal: DealInput) => setEditing({ id, deal, key: Date.now() });

  const toggle = async (d: DealRow, on: boolean) => {
    setPage((p) => ({ ...p, deals: p.deals.map((x) => (x.id === d.id ? { ...x, isActive: on } : x)) }));
    try {
      await setDealActive(businessId, d.id, on);
      await reload();
    } catch {
      showErrorToast("Couldn't change the deal", "Please try again.");
      await reload();
    }
  };

  const remove = async () => {
    if (!removing) return;
    try {
      await deleteDeal(businessId, removing.id);
      showSuccessToast("Deal deleted", "Past orders keep their discount.");
      await reload();
    } catch {
      showErrorToast("Couldn't delete the deal", "Please try again.");
    } finally {
      setRemoving(null);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">Deals</h1>
          <p className="text-muted-foreground">Discounts guests get automatically or with a code. One discount per order: the best one wins.</p>
        </div>
        <Button type="button" className="h-11 rounded-full px-5" onClick={() => open(null, EMPTY_DEAL)}>
          <Plus className="mr-1 h-4 w-4" aria-hidden />
          New deal
        </Button>
      </div>

      {page.deals.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-highlight/10 text-highlight">
            <BadgePercent className="h-6 w-6" aria-hidden />
          </span>
          <h2 className="mt-4 text-lg font-bold">No deals yet</h2>
          <p className="mt-1 text-sm text-muted-foreground">Start from an idea, then change anything you like.</p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {IDEAS.map((i) => (
              <button
                key={i.label}
                type="button"
                onClick={() => open(null, { ...EMPTY_DEAL, ...i.deal })}
                className="h-10 rounded-full border border-border bg-background px-4 text-sm font-medium transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {i.label}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <ul className="grid gap-4 lg:grid-cols-2">
          {page.deals.map((d) => (
            <li key={d.id} className={cn("flex flex-col rounded-2xl border border-border bg-card p-5 shadow-soft", !d.isActive && "opacity-75")}>
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate text-lg font-bold">{d.name}</h2>
                    <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", STATUS[d.status])}>{d.status}</span>
                  </div>
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-sm">
                    <span className="font-semibold text-highlight">{d.badge}</span>
                    {d.code ? (
                      <span className="rounded-full bg-muted px-2.5 py-0.5 font-mono text-xs tracking-wider">{d.code}</span>
                    ) : (
                      <span className="text-xs text-muted-foreground">Automatic</span>
                    )}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">{d.summary}</p>
                </div>
                <Switch checked={d.isActive} onCheckedChange={(v) => toggle(d, v)} aria-label={`${d.name}: ${d.isActive ? "on" : "off"}`} />
              </div>
              <dl className="mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-muted/50 p-3 text-center">
                <div>
                  <dt className="text-xs text-muted-foreground">Orders</dt>
                  <dd className="font-bold tabular-nums">
                    {d.orders}
                    {d.maxUses ? <span className="font-normal text-muted-foreground"> / {d.maxUses}</span> : null}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Sales</dt>
                  <dd className="font-bold tabular-nums">{money(d.sales)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Given</dt>
                  <dd className="font-bold tabular-nums">{money(d.discounts)}</dd>
                </div>
              </dl>
              <div className="mt-4 flex justify-end gap-2">
                <Button type="button" variant="ghost" className="h-10 rounded-full" onClick={() => setRemoving(d)}>
                  <Trash2 className="mr-1 h-4 w-4" aria-hidden />
                  Delete
                </Button>
                <Button type="button" variant="outline" className="h-10 rounded-full" onClick={() => open(d.id, d)}>
                  <Pencil className="mr-1 h-4 w-4" aria-hidden />
                  Edit
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <CombosCard businessId={businessId} combos={page.combos} dishes={page.dishes} categories={page.categories} onChanged={reload} />

      <ComeBackCard businessId={businessId} initial={page.comeBack} />

      {editing && (
        <DealForm
          key={editing.key}
          businessId={businessId}
          open
          id={editing.id}
          deal={editing.deal}
          dishes={page.dishes}
          categories={page.categories}
          club={page.club}
          onClose={() => setEditing(null)}
          onSaved={async () => {
            showSuccessToast(editing.id ? "Deal saved" : "Deal created", "It applies to new orders straight away.");
            setEditing(null);
            await reload();
          }}
        />
      )}

      <AlertDialog open={!!removing} onOpenChange={(o) => !o && setRemoving(null)}>
        <AlertDialogContent className="sm:rounded-2xl">
          <AlertDialogTitle>Delete {removing?.name}?</AlertDialogTitle>
          <AlertDialogDescription>Guests can&apos;t use it any more. Past orders keep their discount. To stop it for a while instead, switch it off.</AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full">Keep it</AlertDialogCancel>
            <AlertDialogAction className="rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={remove}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
