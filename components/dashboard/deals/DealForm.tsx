"use client";

import { useMemo, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@restura/components/ui/dialog";
import { Button } from "@restura/components/ui/button";
import { Input } from "@restura/components/ui/input";
import { Switch } from "@restura/components/ui/switch";
import { MultiSelect } from "@restura/components/ui/multi-select";
import Busy from "@restura/components/custom/Busy";
import { cn } from "@restura/lib/utils";
import { badgeText } from "@restura/lib/deals/rules";
import { cleanDealInput, hhmm, ruleSummary, type DealInput } from "@restura/lib/deals/input";
import { saveDeal } from "@restura/actions/deals/action";

type Kind = DealInput["kind"];
type Pick = { id: string; title: string };

const KINDS: { id: Kind; label: string }[] = [
  { id: "PERCENT", label: "% off" },
  { id: "AMOUNT", label: "$ off" },
  { id: "FREE_DELIVERY", label: "Free delivery" },
  { id: "BUY_X_GET_Y", label: "Buy X get Y" },
];
const DAYS = [1, 2, 3, 4, 5, 6, 0];
const DAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const TYPES = [
  { id: "DINE_IN", label: "Dine-in" },
  { id: "TAKEAWAY", label: "Pickup" },
  { id: "DELIVERY", label: "Delivery" },
];

export const EMPTY_DEAL: DealInput = {
  name: "", kind: "PERCENT", value: 10, scope: "ORDER", menuIds: [], categoryIds: [],
  buyQty: 2, getQty: 1, getPercent: 100, getMenuIds: [], getCategoryIds: [], maxPerOrder: null,
  code: null, membersOnly: false, minSubtotal: null, orderTypes: [], startsAt: null, endsAt: null,
  days: [], startMinute: null, endMinute: null, maxUses: null, perGuest: null,
};

/** Form fields as text, so a half-typed number never jumps around. */
type Form = {
  name: string; kind: Kind; value: string; scope: "ORDER" | "DISHES"; picks: string[];
  buyQty: string; getQty: string; getPercent: string; sameGet: boolean; getPicks: string[]; maxPerOrder: string;
  withCode: boolean; membersOnly: boolean; code: string; minSubtotal: string; orderTypes: string[]; start: string; end: string;
  days: number[]; timed: boolean; from: string; to: string; maxUses: string; perGuest: string;
};

const s = (n: number | null | undefined) => (n == null ? "" : String(n));
const n = (v: string) => (v.trim() === "" ? null : Number(v));
const toPicks = (menuIds: string[], categoryIds: string[]) => [...menuIds.map((x) => `m:${x}`), ...categoryIds.map((x) => `c:${x}`)];
const fromPicks = (p: string[], k: "m" | "c") => p.filter((x) => x.startsWith(`${k}:`)).map((x) => x.slice(2));
const localDay = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const toMin = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : null;
};

function toForm(d: DealInput): Form {
  return {
    name: d.name, kind: d.kind, value: s(d.value || (d.kind === "AMOUNT" ? 5 : 10)), scope: d.scope, picks: toPicks(d.menuIds, d.categoryIds),
    buyQty: s(d.buyQty ?? 2), getQty: s(d.getQty ?? 1), getPercent: s(d.getPercent ?? 100),
    sameGet: !d.getMenuIds.length && !d.getCategoryIds.length, getPicks: toPicks(d.getMenuIds, d.getCategoryIds), maxPerOrder: s(d.maxPerOrder),
    withCode: !!d.code, membersOnly: d.membersOnly, code: d.code ?? "", minSubtotal: s(d.minSubtotal), orderTypes: d.orderTypes,
    start: localDay(d.startsAt), end: localDay(d.endsAt), days: d.days,
    timed: d.startMinute != null, from: d.startMinute != null ? hhmm(d.startMinute) : "12:00", to: d.endMinute != null ? hhmm(d.endMinute) : "15:00",
    maxUses: s(d.maxUses), perGuest: s(d.perGuest),
  };
}

function toInput(f: Form): DealInput {
  const bx = f.kind === "BUY_X_GET_Y";
  return {
    name: f.name, kind: f.kind, value: Number(f.value) || 0, scope: bx ? "DISHES" : f.scope,
    menuIds: fromPicks(f.picks, "m"), categoryIds: fromPicks(f.picks, "c"),
    buyQty: n(f.buyQty), getQty: n(f.getQty), getPercent: n(f.getPercent),
    getMenuIds: bx && !f.sameGet ? fromPicks(f.getPicks, "m") : [], getCategoryIds: bx && !f.sameGet ? fromPicks(f.getPicks, "c") : [],
    maxPerOrder: n(f.maxPerOrder), code: f.withCode ? f.code : null, membersOnly: f.membersOnly, minSubtotal: n(f.minSubtotal),
    orderTypes: f.orderTypes,
    startsAt: f.start ? new Date(`${f.start}T00:00:00`).toISOString() : null,
    endsAt: f.end ? new Date(`${f.end}T23:59:59`).toISOString() : null,
    days: f.days, startMinute: f.timed ? toMin(f.from) : null, endMinute: f.timed ? toMin(f.to) : null,
    maxUses: n(f.maxUses), perGuest: n(f.perGuest),
  };
}

function makeCode(name: string) {
  const word = name.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8) || "DEAL";
  const r = new Uint8Array(1);
  crypto.getRandomValues(r);
  return `${word}${10 + (r[0] % 90)}`;
}

const chip = (on: boolean) =>
  cn(
    "h-10 rounded-full border px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
    on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background hover:bg-muted",
  );
const label = "text-sm font-medium";
const hint = "text-xs text-muted-foreground";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-3 rounded-2xl border border-border p-4">
      <legend className="px-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">{title}</legend>
      {children}
    </fieldset>
  );
}

export default function DealForm({
  businessId,
  open,
  onClose,
  onSaved,
  deal,
  id,
  dishes,
  categories,
  club = false,
}: {
  /** The club is on: offer "Club members only". */
  club?: boolean;
  businessId: string;
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  deal: DealInput;
  id: string | null;
  dishes: Pick[];
  categories: Pick[];
}) {
  const [f, setF] = useState<Form>(() => toForm(deal));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((x) => ({ ...x, [k]: v }));

  const options = useMemo(
    () => [...dishes.map((d) => ({ value: `m:${d.id}`, label: d.title })), ...categories.map((c) => ({ value: `c:${c.id}`, label: `All ${c.title}` }))],
    [dishes, categories],
  );
  const names = useMemo(() => Object.fromEntries([...dishes, ...categories].map((x) => [x.id, x.title])), [dishes, categories]);

  const input = toInput(f);
  const check = cleanDealInput(input, { menuIds: dishes.map((d) => d.id), categoryIds: categories.map((c) => c.id) });
  const preview = check.ok
    ? { badge: badgeText(check.data), summary: ruleSummary(check.data, names) }
    : { badge: badgeText({ ...input, value: Number(f.value) || 0 }), summary: "" };

  const save = async () => {
    if (!check.ok) {
      setError(check.error);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const r = await saveDeal(businessId, id, input);
      if (r.ok) onSaved();
      else setError(r.error);
    } catch (e) {
      setError((e as Error).message || "Couldn't save the deal");
    } finally {
      setSaving(false);
    }
  };

  const bx = f.kind === "BUY_X_GET_Y";

  return (
    <Dialog open={open} onOpenChange={(o) => !o && !saving && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl sm:rounded-2xl">
        <DialogTitle>{id ? "Edit deal" : "New deal"}</DialogTitle>
        <DialogDescription>Guests see it on your website and at checkout. Only one discount applies per order: the best one.</DialogDescription>

        <div className="space-y-4">
          <label className="block space-y-1.5">
            <span className={label}>Name guests see</span>
            <Input value={f.name} maxLength={80} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Lunch special" className="h-10 rounded-full" />
          </label>

          <Section title="What guests get">
            <div role="group" aria-label="Deal type" className="flex flex-wrap gap-2">
              {KINDS.map((k) => (
                <button key={k.id} type="button" aria-pressed={f.kind === k.id} onClick={() => set("kind", k.id)} className={chip(f.kind === k.id)}>
                  {k.label}
                </button>
              ))}
            </div>
            {(f.kind === "PERCENT" || f.kind === "AMOUNT") && (
              <>
                <label className="flex items-center gap-3">
                  <span className={label}>{f.kind === "PERCENT" ? "Percent off" : "Amount off ($)"}</span>
                  <Input type="number" inputMode="decimal" min={f.kind === "PERCENT" ? 1 : 0.5} max={f.kind === "PERCENT" ? 100 : undefined} step={f.kind === "PERCENT" ? 1 : 0.5} value={f.value} onChange={(e) => set("value", e.target.value)} className="h-10 w-28 rounded-full" />
                </label>
                <div role="radiogroup" aria-label="What it covers" className="flex flex-wrap gap-2">
                  <button type="button" role="radio" aria-checked={f.scope === "ORDER"} onClick={() => set("scope", "ORDER")} className={chip(f.scope === "ORDER")}>
                    Whole order
                  </button>
                  <button type="button" role="radio" aria-checked={f.scope === "DISHES"} onClick={() => set("scope", "DISHES")} className={chip(f.scope === "DISHES")}>
                    Chosen dishes
                  </button>
                </div>
                {f.scope === "DISHES" && (
                  <div className="space-y-1">
                    <MultiSelect options={options} selected={f.picks} onChange={(v) => set("picks", typeof v === "function" ? v(f.picks) : v)} placeholder="Pick dishes or categories" />
                    {f.kind === "AMOUNT" && <p className={hint}>Taken off each matching item.</p>}
                  </div>
                )}
              </>
            )}
            {f.kind === "FREE_DELIVERY" && <p className={hint}>The delivery fee becomes free. Works on delivery orders only.</p>}
            {bx && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={label}>Buy</span>
                  <Input aria-label="How many to buy" type="number" min={1} max={20} value={f.buyQty} onChange={(e) => set("buyQty", e.target.value)} className="h-10 w-20 rounded-full" />
                  <span className={label}>get</span>
                  <Input aria-label="How many they get" type="number" min={1} max={20} value={f.getQty} onChange={(e) => set("getQty", e.target.value)} className="h-10 w-20 rounded-full" />
                  <button type="button" aria-pressed={f.getPercent === "100"} onClick={() => set("getPercent", "100")} className={chip(f.getPercent === "100")}>
                    Free
                  </button>
                  <button type="button" aria-pressed={f.getPercent !== "100"} onClick={() => set("getPercent", f.getPercent === "100" ? "50" : f.getPercent)} className={chip(f.getPercent !== "100")}>
                    % off
                  </button>
                  {f.getPercent !== "100" && (
                    <Input aria-label="Percent off the get items" type="number" min={1} max={99} value={f.getPercent} onChange={(e) => set("getPercent", e.target.value)} className="h-10 w-20 rounded-full" />
                  )}
                </div>
                <div className="space-y-1">
                  <span className={label}>Buy from</span>
                  <MultiSelect options={options} selected={f.picks} onChange={(v) => set("picks", typeof v === "function" ? v(f.picks) : v)} placeholder="Pick dishes or categories" />
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={f.sameGet} onChange={(e) => set("sameGet", e.target.checked)} className="h-4 w-4 accent-primary" />
                  They get the same dishes
                </label>
                {!f.sameGet && (
                  <div className="space-y-1">
                    <span className={label}>Get from</span>
                    <MultiSelect options={options} selected={f.getPicks} onChange={(v) => set("getPicks", typeof v === "function" ? v(f.getPicks) : v)} placeholder="e.g. All drinks" />
                  </div>
                )}
                <label className="flex flex-wrap items-center gap-2">
                  <span className={label}>Most times per order</span>
                  <Input type="number" min={1} value={f.maxPerOrder} onChange={(e) => set("maxPerOrder", e.target.value)} placeholder="No limit" className="h-10 w-28 rounded-full" />
                </label>
                <p className={hint}>The cheapest items get the discount. Guests add the free item to their basket themselves.</p>
              </div>
            )}
          </Section>

          <Section title="How guests get it">
            <div role="radiogroup" aria-label="How guests get it" className="flex flex-wrap gap-2">
              <button type="button" role="radio" aria-checked={!f.withCode} onClick={() => set("withCode", false)} className={chip(!f.withCode)}>
                Automatic
              </button>
              <button type="button" role="radio" aria-checked={f.withCode} onClick={() => setF((x) => ({ ...x, withCode: true, code: x.code || makeCode(x.name) }))} className={chip(f.withCode)}>
                With a code
              </button>
            </div>
            {f.withCode ? (
              <div className="flex flex-wrap items-center gap-2">
                <Input aria-label="Code" value={f.code} maxLength={20} onChange={(e) => set("code", e.target.value.toUpperCase())} className="h-10 w-48 rounded-full font-mono tracking-wider" />
                <Button type="button" variant="ghost" className="h-10 rounded-full" onClick={() => set("code", makeCode(f.name))}>
                  Make one up
                </Button>
              </div>
            ) : (
              <p className={hint}>{f.membersOnly ? "Applies by itself for signed-in club members." : "Applies by itself and shows on your website."}</p>
            )}
            {(club || f.membersOnly) && (
              <label className="flex items-center justify-between gap-3 rounded-2xl border border-border px-4 py-3">
                <span>
                  <span className="block text-sm font-medium">Club members only</span>
                  <span className={hint}>Only guests signed in to your club get it. It isn&apos;t shown on your menu.</span>
                </span>
                <Switch checked={f.membersOnly} onCheckedChange={(v) => set("membersOnly", v)} aria-label="Club members only" />
              </label>
            )}
          </Section>

          <Section title="When">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1.5">
                <span className={label}>Starts</span>
                <Input type="date" value={f.start} onChange={(e) => set("start", e.target.value)} className="h-10 rounded-full" />
              </label>
              <label className="space-y-1.5">
                <span className={label}>Ends</span>
                <Input type="date" value={f.end} onChange={(e) => set("end", e.target.value)} className="h-10 rounded-full" />
              </label>
            </div>
            <div role="group" aria-label="Days" className="flex flex-wrap gap-1.5">
              {DAYS.map((d) => {
                const on = f.days.includes(d);
                return (
                  <button key={d} type="button" aria-pressed={on} onClick={() => set("days", on ? f.days.filter((x) => x !== d) : [...f.days, d])} className={cn(chip(on), "w-14 px-0")}>
                    {DAY[d]}
                  </button>
                );
              })}
            </div>
            <p className={hint}>No days picked means every day.</p>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={f.timed} onChange={(e) => set("timed", e.target.checked)} className="h-4 w-4 accent-primary" />
              Only at certain hours
            </label>
            {f.timed && (
              <div className="flex flex-wrap items-center gap-2">
                <Input aria-label="From" type="time" value={f.from} onChange={(e) => set("from", e.target.value)} className="h-10 w-32 rounded-full" />
                <span className="text-sm">to</span>
                <Input aria-label="To" type="time" value={f.to} onChange={(e) => set("to", e.target.value)} className="h-10 w-32 rounded-full" />
                <span className={hint}>In your restaurant&apos;s time zone. An end before the start runs past midnight.</span>
              </div>
            )}
          </Section>

          <Section title="Limits">
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="space-y-1.5">
                <span className={label}>Minimum spend ($)</span>
                <Input type="number" min={0} value={f.minSubtotal} onChange={(e) => set("minSubtotal", e.target.value)} placeholder="None" className="h-10 rounded-full" />
              </label>
              <label className="space-y-1.5">
                <span className={label}>Total uses</span>
                <Input type="number" min={1} value={f.maxUses} onChange={(e) => set("maxUses", e.target.value)} placeholder="No limit" className="h-10 rounded-full" />
              </label>
              <label className="space-y-1.5">
                <span className={label}>Uses per guest</span>
                <Input type="number" min={1} value={f.perGuest} onChange={(e) => set("perGuest", e.target.value)} placeholder="No limit" className="h-10 rounded-full" />
              </label>
            </div>
            {f.kind !== "FREE_DELIVERY" && (
              <div className="space-y-1.5">
                <span className={label}>Order types</span>
                <div role="group" aria-label="Order types" className="flex flex-wrap gap-2">
                  {TYPES.map((t) => {
                    const on = f.orderTypes.includes(t.id);
                    return (
                      <button key={t.id} type="button" aria-pressed={on} onClick={() => set("orderTypes", on ? f.orderTypes.filter((x) => x !== t.id) : [...f.orderTypes, t.id])} className={chip(on)}>
                        {t.label}
                      </button>
                    );
                  })}
                </div>
                <p className={hint}>None picked means all order types.</p>
              </div>
            )}
          </Section>

          <div className="rounded-2xl bg-highlight/10 p-4" aria-live="polite">
            <p className="text-xs font-bold uppercase tracking-wider text-highlight">Guests see</p>
            <p className="mt-1 font-semibold">
              {f.name || "Your deal"} · <span className="text-highlight">{preview.badge}</span>
              {f.withCode && f.code && <span className="ml-2 rounded-full bg-background px-2 py-0.5 font-mono text-xs">{f.code}</span>}
            </p>
            {preview.summary && <p className="mt-0.5 text-sm text-muted-foreground">{preview.summary}</p>}
          </div>

          {error && (
            <p role="alert" className="text-sm font-medium text-destructive">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" className="h-10 rounded-full" disabled={saving} onClick={onClose}>
              Cancel
            </Button>
            <Button type="button" className="h-10 rounded-full px-6" disabled={saving} onClick={save}>
              {saving ? <Busy>Saving…</Busy> : id ? "Save changes" : "Create deal"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
