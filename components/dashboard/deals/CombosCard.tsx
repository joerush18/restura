"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2, UtensilsCrossed, X } from "lucide-react";
import { Button } from "@restura/components/ui/button";
import { Input } from "@restura/components/ui/input";
import { Label } from "@restura/components/ui/label";
import { Switch } from "@restura/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@restura/components/ui/dialog";
import Busy from "@restura/components/custom/Busy";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogTitle } from "@restura/components/ui/alert-dialog";
import { cn } from "@restura/lib/utils";
import { showErrorToast, showSuccessToast } from "@restura/lib/utils/toast-utils";
import { deleteCombo, saveCombo, setComboActive, type ComboRow } from "@restura/actions/deals/action";

type Pick = { id: string; title: string };
type SlotDraft = { id?: string; key: string; name: string; qty: number; menuIds: string[]; categoryIds: string[] };
const money = (n: number) => `$${n.toFixed(2)}`;
const newKey = () => Math.random().toString(36).slice(2);

function slotText(s: { qty: number; name: string; menuIds: string[]; categoryIds: string[] }, names: Record<string, string>) {
  const from = [...s.categoryIds, ...s.menuIds].map((x) => names[x]).filter(Boolean);
  return `${s.qty} ${s.name.toLowerCase()}${from.length ? ` from ${from.join(", ")}` : " (any dish)"}`;
}

/** Combos on the Deals page: set meals at a fixed price that staff pick when taking an order. */
export default function CombosCard({
  businessId,
  combos,
  dishes,
  categories,
  onChanged,
}: {
  businessId: string;
  combos: ComboRow[];
  dishes: Pick[];
  categories: Pick[];
  onChanged: () => Promise<void>;
}) {
  const [editing, setEditing] = useState<ComboRow | "new" | null>(null);
  const [removing, setRemoving] = useState<ComboRow | null>(null);
  const names = Object.fromEntries([...dishes, ...categories].map((x) => [x.id, x.title]));

  const toggle = async (c: ComboRow, on: boolean) => {
    try {
      await setComboActive(businessId, c.id, on);
    } catch {
      showErrorToast("Couldn't change the combo", "Please try again.");
    }
    await onChanged();
  };
  const remove = async () => {
    const c = removing;
    setRemoving(null);
    if (!c) return;
    try {
      await deleteCombo(businessId, c.id);
      showSuccessToast("Combo deleted", "Past orders keep their dishes and prices.");
    } catch {
      showErrorToast("Couldn't delete the combo", "Please try again.");
    }
    await onChanged();
  };

  return (
    <section aria-labelledby="combos-title" className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-soft">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="combos-title" className="text-lg font-bold">
            Combos
          </h2>
          <p className="text-sm text-muted-foreground">Set meals at a fixed price, like “1 main + 1 drink for $18”. Staff pick them when taking an order at a table.</p>
        </div>
        <Button type="button" variant="outline" className="h-10 rounded-full" onClick={() => setEditing("new")}>
          <Plus className="mr-1 h-4 w-4" aria-hidden />
          New combo
        </Button>
      </div>
      {combos.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">No combos yet.</p>
      ) : (
        <ul className="divide-y divide-border">
          {combos.map((c) => (
            <li key={c.id} className={cn("flex flex-wrap items-center gap-3 py-3", !c.isActive && "opacity-70")}>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-highlight/10 text-highlight">
                <UtensilsCrossed className="h-5 w-5" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold">
                  {c.name} · <span className="tabular-nums">{money(c.price)}</span>
                </p>
                <p className="text-sm text-muted-foreground">{c.slots.map((s) => slotText(s, names)).join(" + ")}</p>
              </div>
              <Switch checked={c.isActive} onCheckedChange={(v) => toggle(c, v)} aria-label={`${c.name}: ${c.isActive ? "on" : "off"}`} />
              <Button type="button" variant="ghost" size="sm" className="h-9 rounded-full" aria-label={`Delete ${c.name}`} onClick={() => setRemoving(c)}>
                <Trash2 className="h-4 w-4" aria-hidden />
              </Button>
              <Button type="button" variant="outline" size="sm" className="h-9 rounded-full" onClick={() => setEditing(c)}>
                <Pencil className="mr-1 h-4 w-4" aria-hidden />
                Edit
              </Button>
            </li>
          ))}
        </ul>
      )}
      {editing && (
        <ComboForm
          businessId={businessId}
          combo={editing === "new" ? null : editing}
          dishes={dishes}
          categories={categories}
          onClose={() => setEditing(null)}
          onSaved={async () => {
            showSuccessToast(editing === "new" ? "Combo created" : "Combo saved", "Staff can pick it when taking an order now.");
            setEditing(null);
            await onChanged();
          }}
        />
      )}
      <AlertDialog open={!!removing} onOpenChange={(o) => !o && setRemoving(null)}>
        <AlertDialogContent className="sm:rounded-2xl">
          <AlertDialogTitle>Delete {removing?.name}?</AlertDialogTitle>
          <AlertDialogDescription>Staff can&apos;t pick it any more. Past orders keep their dishes and prices. To stop it for a while instead, switch it off.</AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full">Keep it</AlertDialogCancel>
            <AlertDialogAction className="rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={remove}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}

function ComboForm({ businessId, combo, dishes, categories, onClose, onSaved }: { businessId: string; combo: ComboRow | null; dishes: Pick[]; categories: Pick[]; onClose: () => void; onSaved: () => Promise<void> }) {
  const [name, setName] = useState(combo?.name ?? "");
  const [price, setPrice] = useState(combo ? String(combo.price) : "");
  const [slots, setSlots] = useState<SlotDraft[]>(
    combo?.slots.map((s) => ({ ...s, key: s.id })) ?? [{ key: newKey(), name: "Main", qty: 1, menuIds: [], categoryIds: [] }]
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const patch = (key: string, p: Partial<SlotDraft>) => setSlots((ss) => ss.map((s) => (s.key === key ? { ...s, ...p } : s)));
  const flip = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const r = await saveCombo(businessId, combo?.id ?? null, { name, price: Number(price), slots: slots.map(({ key: _k, ...s }) => ({ ...s, id: s.id ?? "" })) });
      if (!r.ok) return setError(r.error);
      await onSaved();
    } catch {
      setError("Couldn't save the combo. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg rounded-2xl">
        <DialogHeader>
          <DialogTitle>{combo ? "Edit combo" : "New combo"}</DialogTitle>
          <DialogDescription>Give it a price, then add a slot for each part of the meal.</DialogDescription>
        </DialogHeader>
        <form onSubmit={save} className="max-h-[65vh] space-y-5 overflow-y-auto pr-1">
          <div className="grid grid-cols-[1fr_120px] gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="combo-name">Name</Label>
              <Input id="combo-name" value={name} maxLength={60} placeholder="Lunch set" onChange={(e) => setName(e.target.value)} className="h-11 rounded-full" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="combo-price">Price ($)</Label>
              <Input id="combo-price" inputMode="decimal" value={price} placeholder="18.00" onChange={(e) => setPrice(e.target.value)} className="h-11 rounded-full" />
            </div>
          </div>

          {slots.map((s, n) => (
            <fieldset key={s.key} className="space-y-3 rounded-2xl border border-border p-4">
              <legend className="sr-only">Slot {n + 1}</legend>
              <div className="flex items-end gap-2">
                <div className="w-20 space-y-1.5">
                  <Label htmlFor={`qty-${s.key}`}>How many</Label>
                  <Input id={`qty-${s.key}`} type="number" min={1} max={5} value={s.qty} onChange={(e) => patch(s.key, { qty: Number(e.target.value) || 1 })} className="h-10 rounded-full" />
                </div>
                <div className="flex-1 space-y-1.5">
                  <Label htmlFor={`slot-${s.key}`}>Slot name</Label>
                  <Input id={`slot-${s.key}`} value={s.name} maxLength={40} placeholder="Drink" onChange={(e) => patch(s.key, { name: e.target.value })} className="h-10 rounded-full" />
                </div>
                {slots.length > 1 && (
                  <Button type="button" variant="ghost" size="sm" className="h-10 rounded-full" aria-label={`Remove slot ${s.name || n + 1}`} onClick={() => setSlots((ss) => ss.filter((x) => x.key !== s.key))}>
                    <X className="h-4 w-4" aria-hidden />
                  </Button>
                )}
              </div>
              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground">Takes dishes from (none picked = any dish)</p>
                <div className="flex flex-wrap gap-2">
                  {categories.map((c) => (
                    <button key={c.id} type="button" aria-pressed={s.categoryIds.includes(c.id)} onClick={() => patch(s.key, { categoryIds: flip(s.categoryIds, c.id) })} className={cn("h-9 rounded-full border px-3 text-sm", s.categoryIds.includes(c.id) ? "border-primary bg-primary/10 font-medium" : "border-border hover:bg-muted")}>
                      {c.title}
                    </button>
                  ))}
                </div>
                <details>
                  <summary className="cursor-pointer text-xs font-medium text-muted-foreground hover:text-foreground">Or pick dishes{s.menuIds.length ? ` (${s.menuIds.length})` : ""}</summary>
                  <div className="mt-2 flex max-h-40 flex-wrap gap-2 overflow-y-auto">
                    {dishes.map((d) => (
                      <button key={d.id} type="button" aria-pressed={s.menuIds.includes(d.id)} onClick={() => patch(s.key, { menuIds: flip(s.menuIds, d.id) })} className={cn("h-9 rounded-full border px-3 text-sm", s.menuIds.includes(d.id) ? "border-primary bg-primary/10 font-medium" : "border-border hover:bg-muted")}>
                        {d.title}
                      </button>
                    ))}
                  </div>
                </details>
              </div>
            </fieldset>
          ))}
          {slots.length < 8 && (
            <Button type="button" variant="outline" className="w-full rounded-full" onClick={() => setSlots((ss) => [...ss, { key: newKey(), name: "", qty: 1, menuIds: [], categoryIds: [] }])}>
              <Plus className="mr-1 h-4 w-4" aria-hidden />
              Add a slot
            </Button>
          )}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <Button type="submit" className="h-11 w-full rounded-full" disabled={saving}>
            {saving ? <Busy>Saving…</Busy> : combo ? "Save combo" : "Create combo"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
