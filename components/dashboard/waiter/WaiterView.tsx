"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, BadgePercent, ClipboardList, History, Minus, Plus, RotateCcw, StickyNote, Trash2, UtensilsCrossed } from "lucide-react";
import { Button } from "@restura/components/ui/button";
import { Input } from "@restura/components/ui/input";
import { Textarea } from "@restura/components/ui/textarea";
import { Skeleton } from "@restura/components/ui/skeleton";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@restura/components/ui/dialog";
import Busy from "@restura/components/custom/Busy";
import { showErrorToast, showSuccessToast } from "@restura/lib/utils/toast-utils";
import { priceChoices, selectionFromChosen, type Selection } from "@restura/lib/menu/options";
import { cn } from "@restura/lib/utils";
import { counterData, counterQuote, placeCounterOrder, type CounterData, type CounterDish } from "@restura/actions/counter/action";
import type { BillView } from "@restura/services/bill.service";
import { useFloorChanges } from "@restura/hooks/useFloorChanges";

const money = (n: number) => `$${n.toFixed(2)}`;
const NOTE_MAX = 140; // the server keeps the first 140 characters

type ComboPart = { slotId: string; dish: CounterDish; options?: Selection; summary: string };
type Combo = CounterData["combos"][number];
/** A ticket line: one dish (with its choices), or one combo whose parts are its chosen dishes. */
type Line = { id: string; dish: CounterDish; quantity: number; options?: Selection; summary: string; unit: number; note: string; combo?: { id: string; name: string; parts: ComboPart[] } };
const COMBOS = "__combos";
const lineTitle = (l: Line) => l.combo?.name ?? l.dish.title;
type Quote = { total: number; discount: number; label: string | null; codeMessage: string | null };

const sameChoice = (a?: Selection, b?: Selection) => JSON.stringify(a ?? {}) === JSON.stringify(b ?? {});

/** Waiter: pick a table, take the order (options and notes), send it to the kitchen. */
export default function WaiterView({ businessId, initialTable }: { businessId: string; initialTable: string | null }) {
  const [data, setData] = useState<CounterData | null>(null);
  const [failed, setFailed] = useState(false);
  const tableId = initialTable ?? "";
  const [cat, setCat] = useState<string | null>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const [noteFor, setNoteFor] = useState<string | null>(null);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [sending, setSending] = useState<null | "send" | "CASH" | "CARD">(null);
  const [picking, setPicking] = useState<CounterDish | null>(null);
  const [pickingCombo, setPickingCombo] = useState<Combo | null>(null);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const d = await counterData(businessId);
      setData(d);
      setCat((c) => c ?? (d.combos.length ? COMBOS : d.categories[0]?.id) ?? null);
    } catch {
      setFailed(true);
    }
  }, [businessId]);
  useEffect(() => {
    load();
  }, [load]);
  // A table seated on the floor plan, or a new order from a QR code, shows up within a few seconds.
  useFloorChanges(businessId, load);

  const items = useMemo(
    () =>
      lines.flatMap((l) =>
        l.combo
          ? // Each combo becomes its dishes, grouped by a key per combo (the note goes with the first dish).
            Array.from({ length: l.quantity }, (_, q) =>
              l.combo!.parts.map((p, n) => ({ menuId: p.dish.id, quantity: 1, options: p.options, note: n === 0 ? l.note.trim() || undefined : undefined, combo: { id: l.combo!.id, key: `${l.id}-${q}`, slotId: p.slotId } }))
            ).flat()
          : [{ menuId: l.dish.id, quantity: l.quantity, options: l.options, note: l.note.trim() || undefined }]
      ),
    [lines]
  );
  useEffect(() => {
    if (!items.length) {
      setQuote(null);
      setQuoting(false);
      return;
    }
    let live = true;
    setQuoting(true);
    const t = setTimeout(() => {
      counterQuote(businessId, items, null)
        .then((q) => live && setQuote(q))
        .catch(() => live && setQuote(null))
        .finally(() => live && setQuoting(false));
    }, 300);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [businessId, items]);

  const add = (dish: CounterDish, options?: Selection, note = "") => {
    const { extra, chosen } = dish.options.length ? priceChoices(dish.options, options) : { extra: 0, chosen: [] };
    setLines((ls) => {
      // The same dish with the same choices and no note just goes up by one; a note makes its own line.
      const same = !note.trim() && ls.find((l) => l.dish.id === dish.id && sameChoice(l.options, options) && !l.note.trim());
      if (same) return ls.map((l) => (l.id === same.id ? { ...l, quantity: Math.min(99, l.quantity + 1) } : l));
      return [...ls, { id: crypto.randomUUID(), dish, quantity: 1, options, summary: chosen.map((c) => c.choice).join(", "), unit: dish.price + extra, note: note.slice(0, NOTE_MAX) }];
    });
  };
  const addCombo = (c: Combo, parts: ComboPart[]) => {
    const extra = parts.reduce((s, p) => s + (p.dish.options.length ? priceChoices(p.dish.options, p.options).extra : 0), 0);
    const summary = parts.map((p) => `${p.dish.title}${p.summary ? ` (${p.summary})` : ""}`).join(", ");
    setLines((ls) => [...ls, { id: crypto.randomUUID(), dish: parts[0].dish, quantity: 1, summary, unit: c.price + extra, note: "", combo: { id: c.id, name: c.name, parts } }]);
  };
  const bump = (id: string, by: number) => setLines((ls) => ls.flatMap((l) => (l.id !== id ? [l] : l.quantity + by <= 0 ? [] : [{ ...l, quantity: Math.min(99, l.quantity + by) }])));
  const setNote = (id: string, note: string) => setLines((ls) => ls.map((l) => (l.id === id ? { ...l, note: note.slice(0, NOTE_MAX) } : l)));

  const subtotal = lines.reduce((s, l) => s + l.unit * l.quantity, 0);
  const total = quote?.total ?? subtotal;
  const count = lines.reduce((s, l) => s + l.quantity, 0);
  const atEnd = data?.dineInPayment !== "ON_ORDER";
  const table = data?.tables.find((t) => t.id === tableId);
  const bill = tableId ? data?.openBills.find((b) => b.tableId === tableId) : undefined;
  const ready = lines.length > 0 && !!table && !quoting;

  const send = async (pay: "CASH" | "CARD" | null) => {
    if (!table) return;
    setSending(pay ?? "send");
    const r = await placeCounterOrder(businessId, { tableId: table.id, pay, code: null, items }).catch(() => ({ ok: false as const, message: "Couldn't place the order. Please try again." }));
    setSending(null);
    if (!r.ok) return showErrorToast("Not sent", r.message);
    showSuccessToast("Sent to kitchen", `#${r.code} · ${table.name}`);
    setLines([]);
    setNoteFor(null);
    load();
  };

  if (failed)
    return (
      <div className="max-w-md space-y-3 rounded-2xl border border-border bg-card p-6">
        <p className="font-semibold">Couldn&apos;t load the waiter screen</p>
        <p className="text-sm text-muted-foreground">Check your connection and try again.</p>
        <Button className="rounded-full" onClick={load}>
          Try again
        </Button>
      </div>
    );
  if (!data) return <WaiterSkeleton />;
  if (!data.tables.length) return <NoTables businessId={businessId} />;

  // The table was removed or switched off since the link was made.
  if (!table)
    return (
      <div className="max-w-md space-y-3 rounded-2xl border border-border bg-card p-6">
        <p className="font-semibold">This table isn&apos;t available</p>
        <p className="text-sm text-muted-foreground">Pick a table on the floor plan to take an order.</p>
        <Button asChild className="rounded-full">
          <Link href={`/${businessId}/table-status`}>Go to the floor plan</Link>
        </Button>
      </div>
    );

  const dishes = data.categories.find((c) => c.id === cat)?.dishes ?? [];
  const allDishes = new Map(data.categories.flatMap((c) => c.dishes.map((d) => [d.id, d] as const)));
  // Repeat a past item: same choices and note when they still exist, otherwise open the dish to choose again.
  const again = (p: PastLine) => {
    const dish = allDishes.get(p.menuId);
    if (!dish) return;
    const sel = selectionFromChosen(dish.options, p.chosen);
    if (!sel) return setPicking(dish);
    add(dish, dish.options.length ? sel : undefined, p.note ?? "");
  };

  // Step 2: the order.
  return (
    <div className="space-y-5 pb-28 lg:pb-0">
      <div className="flex flex-wrap items-center gap-3">
        <Button asChild variant="outline" size="sm" className="rounded-full">
          <Link href={`/${businessId}/table-status?table=${table.id}`} aria-disabled={!!sending} onClick={(e) => sending && e.preventDefault()}>
            <ArrowLeft className="mr-1 h-4 w-4" aria-hidden />
            Floor plan
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{table.name}</h1>
          <p className="text-sm text-muted-foreground">
            {table.seated ?? "Not seated yet: sending seats the guests here"}
            {atEnd && bill ? ` · ${money(bill.total)} on the bill` : ""}
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <section aria-label="Menu" className="space-y-4">
          {atEnd && bill && bill.rounds.length > 0 && <PastOrders bill={bill} available={(id) => allDishes.has(id)} onAgain={again} />}
          <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
            {data.combos.length > 0 && (
              <button
                type="button"
                onClick={() => setCat(COMBOS)}
                className={cn("h-10 shrink-0 rounded-full border px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", cat === COMBOS ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-muted")}
              >
                Combos
              </button>
            )}
            {data.categories.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCat(c.id)}
                className={cn("h-10 shrink-0 rounded-full border px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", c.id === cat ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-muted")}
              >
                {c.title}
              </button>
            ))}
          </div>
          {cat === COMBOS ? (
            <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
              {data.combos.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setPickingCombo(c)}
                  className="flex flex-col gap-1 rounded-2xl border border-border bg-card p-4 text-left transition-colors hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="font-semibold leading-snug">{c.name}</span>
                  <span className="text-xs text-muted-foreground">{c.slots.map((sl) => `${sl.qty} ${sl.name.toLowerCase()}`).join(" + ")}</span>
                  <span className="mt-auto pt-2 text-sm font-medium tabular-nums">{money(c.price)}</span>
                </button>
              ))}
            </div>
          ) : data.categories.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">Add dishes to your menu to take orders here.</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
              {dishes.map((d) => {
                const inTicket = lines.filter((l) => !l.combo && l.dish.id === d.id).reduce((s, l) => s + l.quantity, 0);
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setPicking(d)}
                    className="group flex gap-3 rounded-2xl border border-border bg-card p-3 text-left transition-colors hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-muted">
                      {d.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={d.image} alt="" className="h-full w-full object-cover" loading="lazy" />
                      ) : (
                        <UtensilsCrossed className="absolute inset-0 m-auto h-6 w-6 text-muted-foreground" aria-hidden />
                      )}
                      {inTicket > 0 && <span className="absolute right-1 top-1 flex h-6 min-w-6 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-bold text-primary-foreground">{inTicket}</span>}
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className="font-semibold leading-snug">{d.title}</span>
                      {data.dishDeals[d.id]?.[0] && (
                        <span className="mt-1 inline-flex w-fit items-center gap-1 rounded-full bg-highlight/10 px-2 py-0.5 text-xs font-semibold text-highlight">
                          <BadgePercent className="h-3 w-3" aria-hidden />
                          {data.dishDeals[d.id][0].badge}
                        </span>
                      )}
                      {d.description && <span className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{d.description}</span>}
                      <span className="mt-auto pt-2 text-sm font-medium tabular-nums">
                        {money(d.price)}
                        {d.options.length > 0 && <span className="font-normal text-muted-foreground"> · options</span>}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        <aside aria-label="Order" className="lg:sticky lg:top-20 lg:self-start">
          <div id="ticket" className="space-y-3 rounded-2xl border border-border bg-card p-4">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <ClipboardList className="h-4 w-4" aria-hidden />
              Order for {table.name}
            </p>
            {lines.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">Tap a dish to add it.</p>
            ) : (
              <ul className="divide-y divide-border">
                {lines.map((l) => (
                  <li key={l.id} className="space-y-2 py-2.5">
                    <div className="flex items-start gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium">{lineTitle(l)}</p>
                        {l.summary && <p className="text-xs text-muted-foreground">{l.summary}</p>}
                        {l.note && noteFor !== l.id && <p className="text-xs italic text-muted-foreground">“{l.note}”</p>}
                      </div>
                      <span className="text-sm tabular-nums">{money(l.unit * l.quantity)}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button type="button" aria-label={l.quantity === 1 ? `Remove ${lineTitle(l)}` : `One less ${lineTitle(l)}`} onClick={() => bump(l.id, -1)} className="flex h-9 w-9 items-center justify-center rounded-full border border-border hover:bg-muted">
                        {l.quantity === 1 ? <Trash2 className="h-4 w-4" aria-hidden /> : <Minus className="h-4 w-4" aria-hidden />}
                      </button>
                      <span className="w-7 text-center text-sm tabular-nums">{l.quantity}</span>
                      <button type="button" aria-label={`One more ${lineTitle(l)}`} onClick={() => bump(l.id, 1)} className="flex h-9 w-9 items-center justify-center rounded-full border border-border hover:bg-muted">
                        <Plus className="h-4 w-4" aria-hidden />
                      </button>
                      <button type="button" onClick={() => setNoteFor(noteFor === l.id ? null : l.id)} className="ml-auto inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground">
                        <StickyNote className="h-3.5 w-3.5" aria-hidden />
                        {l.note ? "Edit note" : "Add note"}
                      </button>
                    </div>
                    {noteFor === l.id && (
                      <Input
                        autoFocus
                        aria-label={`Note for ${lineTitle(l)}`}
                        placeholder="e.g. no onions, extra spicy"
                        value={l.note}
                        maxLength={NOTE_MAX}
                        onChange={(e) => setNote(l.id, e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && setNoteFor(null)}
                        className="h-10 rounded-full"
                      />
                    )}
                  </li>
                ))}
              </ul>
            )}
            {!!quote?.discount && (
              <div className="flex justify-between text-sm text-primary">
                <span>Discount{quote.label ? ` (${quote.label})` : ""}</span>
                <span className="tabular-nums">−{money(quote.discount)}</span>
              </div>
            )}
            <div className="flex items-baseline justify-between border-t border-border pt-3">
              <span className="font-semibold">Total</span>
              {quoting ? <Skeleton className="h-7 w-20" aria-label="Checking price" /> : <span className="text-2xl font-bold tabular-nums">{money(total)}</span>}
            </div>
            <SendButtons atEnd={atEnd} ready={ready} sending={sending} total={total} quoting={quoting} onSend={send} />
            {atEnd && <p className="text-center text-xs text-muted-foreground">Goes on {table.name}&apos;s bill, paid before the guests leave.</p>}
          </div>
        </aside>
      </div>

      {/* Phones: the order total stays in reach at the bottom. */}
      {lines.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 p-3 backdrop-blur lg:hidden">
          <a href="#ticket" className="flex h-12 items-center justify-between rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">
            <span>
              {count} {count === 1 ? "item" : "items"} · review order
            </span>
            <span className="tabular-nums">{quoting ? "…" : money(total)}</span>
          </a>
        </div>
      )}

      {pickingCombo && (
        <ComboDialog
          combo={pickingCombo}
          dishes={allDishes}
          onClose={() => setPickingCombo(null)}
          onAdd={(parts) => {
            addCombo(pickingCombo, parts);
            setPickingCombo(null);
          }}
        />
      )}
      {picking && (
        <DishDialog
          dish={picking}
          deals={data.dishDeals[picking.id] ?? []}
          atEnd={atEnd}
          onClose={() => setPicking(null)}
          onAdd={(sel, note) => {
            add(picking, sel, note);
            setPicking(null);
          }}
        />
      )}
    </div>
  );
}

type PastLine = { key: string; menuId: string; title: string; detail: string; chosen: unknown; note: string | null; quantity: number; combo: string | null };

/** What the table has already ordered on its open bill: the same dish, choices and note make one line. */
function pastLines(bill: BillView): PastLine[] {
  const lines = new Map<string, PastLine>();
  for (const r of bill.rounds)
    for (const i of r.items) {
      const key = `${i.menuId}|${i.detail}|${i.combo ?? ""}`;
      const l = lines.get(key);
      if (l) l.quantity += i.quantity;
      else lines.set(key, { key, menuId: i.menuId, title: i.title, detail: i.detail, chosen: i.chosen, note: i.note, quantity: i.quantity, combo: i.combo });
    }
  return Array.from(lines.values());
}

function PastOrders({ bill, available, onAgain }: { bill: BillView; available: (menuId: string) => boolean; onAgain: (p: PastLine) => void }) {
  const lines = pastLines(bill);
  return (
    <details open className="group rounded-2xl border border-border bg-card">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-2xl">
        <span className="flex items-center gap-2 text-sm font-semibold">
          <History className="h-4 w-4" aria-hidden />
          Already ordered
          <span className="font-normal text-muted-foreground">
            · {bill.rounds.length} {bill.rounds.length === 1 ? "order" : "orders"} · {money(bill.total)} unpaid
          </span>
        </span>
        <span className="text-xs text-muted-foreground group-open:hidden">Show</span>
        <span className="hidden text-xs text-muted-foreground group-open:inline">Hide</span>
      </summary>
      <ul className="divide-y divide-border border-t border-border">
        {lines.map((l) => (
          <li key={l.key} className="flex items-center gap-3 px-4 py-2.5">
            <span className="w-8 shrink-0 text-sm tabular-nums text-muted-foreground">{l.quantity}×</span>
            <span className="min-w-0 flex-1 text-sm">
              <span className="font-medium">{l.title}</span>
              {l.detail && <span className="block text-xs text-muted-foreground">{l.detail}</span>}
            </span>
            {l.combo ? (
              <span className="shrink-0 text-xs text-muted-foreground">In {l.combo}</span>
            ) : available(l.menuId) ? (
              <Button size="sm" variant="outline" className="h-9 shrink-0 rounded-full" aria-label={`Add ${l.title} again`} onClick={() => onAgain(l)}>
                <RotateCcw className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                Again
              </Button>
            ) : (
              <span className="shrink-0 text-xs text-muted-foreground">Not available now</span>
            )}
          </li>
        ))}
      </ul>
    </details>
  );
}

function SendButtons({ atEnd, ready, sending, total, quoting, onSend }: { atEnd: boolean; ready: boolean; sending: null | "send" | "CASH" | "CARD"; total: number; quoting: boolean; onSend: (p: "CASH" | "CARD" | null) => void }) {
  if (atEnd)
    return (
      <Button className="h-12 w-full rounded-full" disabled={!ready || !!sending} onClick={() => onSend(null)}>
        {sending ? <Busy>Sending…</Busy> : quoting ? <Busy>Checking price…</Busy> : "Send to kitchen"}
      </Button>
    );
  return (
    <div className="grid grid-cols-2 gap-2">
      {(["CASH", "CARD"] as const).map((m) => (
        <Button key={m} variant={m === "CASH" ? "default" : "outline"} className="h-12 rounded-full" disabled={!ready || !!sending} onClick={() => onSend(m)}>
          {sending === m ? <Busy>Sending…</Busy> : `${m === "CASH" ? "Cash" : "Card"} · ${quoting ? "…" : money(total)}`}
        </Button>
      ))}
    </div>
  );
}

/** A dish's options (within each group's min and max) and a note for the kitchen. */
function DishDialog({
  dish,
  deals,
  atEnd,
  onClose,
  onAdd,
}: {
  dish: CounterDish;
  deals: { name: string; badge: string }[];
  atEnd: boolean;
  onClose: () => void;
  onAdd: (s: Selection | undefined, note: string) => void;
}) {
  const [sel, setSel] = useState<Selection>(() =>
    Object.fromEntries(dish.options.map((g) => [g.id, g.min === 1 && g.max === 1 ? [g.choices.find((c) => c.isAvailable !== false)?.id].filter(Boolean) as string[] : []])),
  );
  const [note, setNote] = useState("");
  const toggle = (gid: string, cid: string, max: number) =>
    setSel((s) => {
      const cur = s[gid] ?? [];
      if (max === 1) return { ...s, [gid]: cur[0] === cid ? [] : [cid] };
      return { ...s, [gid]: cur.includes(cid) ? cur.filter((x) => x !== cid) : cur.length < max ? [...cur, cid] : cur };
    });
  const missing = dish.options.find((g) => (sel[g.id]?.length ?? 0) < g.min);
  let extra = 0;
  try {
    extra = dish.options.length ? priceChoices(dish.options, sel).extra : 0;
  } catch {
    extra = 0;
  }
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md rounded-2xl">
        <DialogHeader>
          <DialogTitle>{dish.title}</DialogTitle>
          {dish.description && <DialogDescription>{dish.description}</DialogDescription>}
        </DialogHeader>
        <div className="max-h-[55vh] space-y-5 overflow-y-auto pr-1">
          {deals.length > 0 && (
            <div className="space-y-1 rounded-2xl bg-highlight/10 p-3">
              {deals.map((d) => (
                <p key={`${d.name}|${d.badge}`} className="flex items-center gap-2 text-sm">
                  <BadgePercent className="h-4 w-4 shrink-0 text-highlight" aria-hidden />
                  <span>
                    <span className="font-semibold text-highlight">{d.badge}</span> · {d.name}
                  </span>
                </p>
              ))}
              <p className="text-xs text-muted-foreground">{atEnd ? "Taken off when the bill is paid." : "Taken off this order automatically."}</p>
            </div>
          )}
          {dish.options.map((g) => (
            <fieldset key={g.id} className="space-y-2">
              <legend className="text-sm font-semibold">
                {g.name}
                <span className="ml-2 font-normal text-muted-foreground">{g.min > 0 ? (g.max === 1 ? "Choose 1" : `Choose ${g.min}–${g.max}`) : g.max === 1 ? "Optional" : `Up to ${g.max}`}</span>
              </legend>
              <div className="flex flex-wrap gap-2">
                {g.choices.map((c) => {
                  const on = sel[g.id]?.includes(c.id);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      disabled={c.isAvailable === false}
                      aria-pressed={on}
                      onClick={() => toggle(g.id, c.id, g.max)}
                      className={cn("h-10 rounded-full border px-4 text-sm disabled:opacity-40", on ? "border-primary bg-primary/10 font-medium" : "border-border hover:bg-muted")}
                    >
                      {c.name}
                      {c.price ? ` +${money(c.price)}` : ""}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          ))}
          <div className="space-y-2">
            <label htmlFor="dish-note" className="text-sm font-semibold">
              Note for the kitchen <span className="font-normal text-muted-foreground">(optional)</span>
            </label>
            <Textarea id="dish-note" rows={2} maxLength={NOTE_MAX} placeholder="e.g. no onions, sauce on the side" value={note} onChange={(e) => setNote(e.target.value)} className="rounded-2xl" />
          </div>
        </div>
        <Button className="h-12 w-full rounded-full" disabled={!!missing} onClick={() => onAdd(dish.options.length ? sel : undefined, note.trim())}>
          {missing ? `Choose ${missing.name.toLowerCase()}` : `Add · ${money(dish.price + extra)}`}
        </Button>
      </DialogContent>
    </Dialog>
  );
}


function WaiterSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading the waiter screen">
      <div className="space-y-3">
        <Skeleton className="h-6 w-28 rounded-full" />
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-72" />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {Array.from({ length: 10 }, (_, i) => (
          <Skeleton key={`s${i}`} className="h-28 rounded-2xl" />
        ))}
      </div>
    </div>
  );
}

export function NoTables({ businessId }: { businessId: string }) {
  return (
    <div className="max-w-xl space-y-3 rounded-2xl border border-border bg-card p-6">
      <p className="font-semibold">This works with your tables</p>
      <p className="text-sm text-muted-foreground">Guests are seated at a table, and every order and the bill belong to it. Add tables on the floor plan (part of Pro) to start.</p>
      <Link href={`/${businessId}/settings/plan`} className="inline-flex h-10 items-center rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90">
        See Pro
      </Link>
    </div>
  );
}

/** A combo: one dropdown per place in each slot ("Main", "Drink 1", "Drink 2"), plus the chosen dish's options. */
function ComboDialog({ combo, dishes, onClose, onAdd }: { combo: Combo; dishes: Map<string, CounterDish>; onClose: () => void; onAdd: (parts: ComboPart[]) => void }) {
  const places = combo.slots.flatMap((sl) => Array.from({ length: sl.qty }, (_, n) => ({ key: `${sl.id}-${n}`, slot: sl, label: sl.qty > 1 ? `${sl.name} ${n + 1}` : sl.name })));
  const defaults = (d: CounterDish): Selection =>
    Object.fromEntries(d.options.map((g) => [g.id, g.min === 1 && g.max === 1 ? ([g.choices.find((c) => c.isAvailable !== false)?.id].filter(Boolean) as string[]) : []]));
  const [picked, setPicked] = useState<Record<string, { dishId: string; sel: Selection }>>({});
  const choose = (key: string, dishId: string) => {
    const d = dishes.get(dishId);
    setPicked((p) => ({ ...p, [key]: { dishId, sel: d ? defaults(d) : {} } }));
  };
  const toggle = (key: string, gid: string, cid: string, max: number) =>
    setPicked((p) => {
      const cur = p[key].sel[gid] ?? [];
      const next = max === 1 ? (cur[0] === cid ? [] : [cid]) : cur.includes(cid) ? cur.filter((x) => x !== cid) : cur.length < max ? [...cur, cid] : cur;
      return { ...p, [key]: { ...p[key], sel: { ...p[key].sel, [gid]: next } } };
    });
  const missing = places.find((pl) => {
    const pk = picked[pl.key];
    const d = pk && dishes.get(pk.dishId);
    return !d || d.options.some((g) => (pk.sel[g.id]?.length ?? 0) < g.min);
  });
  const extra = places.reduce((s, pl) => {
    const pk = picked[pl.key];
    const d = pk && dishes.get(pk.dishId);
    if (!d || !d.options.length) return s;
    try {
      return s + priceChoices(d.options, pk.sel).extra;
    } catch {
      return s;
    }
  }, 0);

  const add = () => {
    const parts: ComboPart[] = places.map((pl) => {
      const pk = picked[pl.key];
      const d = dishes.get(pk.dishId)!;
      const chosen = d.options.length ? priceChoices(d.options, pk.sel).chosen : [];
      return { slotId: pl.slot.id, dish: d, options: d.options.length ? pk.sel : undefined, summary: chosen.map((c) => c.choice).join(", ") };
    });
    onAdd(parts);
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md rounded-2xl">
        <DialogHeader>
          <DialogTitle>{combo.name}</DialogTitle>
          <DialogDescription>
            {money(combo.price)} · choose a dish for each part.
          </DialogDescription>
        </DialogHeader>
        <div className="max-h-[60vh] space-y-4 overflow-y-auto pr-1">
          {places.map((pl) => {
            const pk = picked[pl.key];
            const d = pk && dishes.get(pk.dishId);
            return (
              <div key={pl.key} className="space-y-2">
                <label htmlFor={`place-${pl.key}`} className="text-sm font-semibold">
                  {pl.label}
                </label>
                <select
                  id={`place-${pl.key}`}
                  value={pk?.dishId ?? ""}
                  onChange={(e) => choose(pl.key, e.target.value)}
                  className="h-11 w-full rounded-full border border-border bg-background px-4 text-sm"
                >
                  <option value="" disabled>
                    Choose {pl.label.toLowerCase()}
                  </option>
                  {pl.slot.dishIds.map((id) => {
                    const x = dishes.get(id);
                    return x ? (
                      <option key={id} value={id}>
                        {x.title}
                      </option>
                    ) : null;
                  })}
                </select>
                {d?.options.map((g) => (
                  <fieldset key={g.id} className="space-y-1.5 pl-1">
                    <legend className="text-xs font-medium text-muted-foreground">
                      {g.name} · {g.min > 0 ? (g.max === 1 ? "choose 1" : `choose ${g.min}–${g.max}`) : g.max === 1 ? "optional" : `up to ${g.max}`}
                    </legend>
                    <div className="flex flex-wrap gap-2">
                      {g.choices.map((c) => {
                        const on = pk.sel[g.id]?.includes(c.id);
                        return (
                          <button
                            key={c.id}
                            type="button"
                            disabled={c.isAvailable === false}
                            aria-pressed={on}
                            onClick={() => toggle(pl.key, g.id, c.id, g.max)}
                            className={cn("h-9 rounded-full border px-3 text-sm disabled:opacity-40", on ? "border-primary bg-primary/10 font-medium" : "border-border hover:bg-muted")}
                          >
                            {c.name}
                            {c.price ? ` +${money(c.price)}` : ""}
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>
                ))}
              </div>
            );
          })}
        </div>
        <Button className="h-12 w-full rounded-full" disabled={!!missing} onClick={add}>
          {missing ? `Choose ${missing.label.toLowerCase()}` : `Add combo · ${money(combo.price + extra)}`}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
