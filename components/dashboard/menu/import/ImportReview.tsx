"use client";

import { useMemo, useState } from "react";
import { X } from "lucide-react";
import Busy from "@restura/components/custom/Busy";
import { Button } from "@restura/components/ui/button";
import { Input } from "@restura/components/ui/input";
import { importDishes } from "@restura/actions/menu/import";
import type { DraftCategory, DraftDish } from "@restura/lib/menu/import";
import { showErrorToast, showSuccessToast } from "@restura/lib/utils/toast-utils";
import { cn } from "@restura/lib/utils";

const FLAG: Record<string, string> = {
  duplicate: "Already on your menu",
  "options-dropped": "Options dropped: check in the dish editor",
  "over-limit": "Over 150 dishes",
  written: "Description written by AI: check it",
};

const optionLine = (d: DraftDish) =>
  d.options.map((g) => `${g.name}: ${g.choices.map((c) => (c.price ? `${c.name} +$${c.price}` : c.name)).join(" / ")}`).join(" · ");

/** The owner checks what was read, fixes it, and adds the ticked dishes in one go. */
export default function ImportReview({
  businessId,
  initial,
  notes,
  onBack,
  onDone,
}: {
  businessId: string;
  initial: DraftCategory[];
  notes: string[];
  onBack: () => void;
  onDone: (count: number) => void;
}) {
  const [cats, setCats] = useState(initial);
  const [saving, setSaving] = useState(false);

  const ticked = useMemo(() => cats.flatMap((c) => c.dishes.filter((d) => d.ticked)), [cats]);
  const missing = ticked.filter((d) => !d.price.trim()).length;

  const setDish = (ci: number, key: string, patch: Partial<DraftDish>) =>
    setCats((cs) => cs.map((c, i) => (i !== ci ? c : { ...c, dishes: c.dishes.map((d) => (d.key === key ? { ...d, ...patch } : d)) })));
  const setName = (ci: number, name: string) => setCats((cs) => cs.map((c, i) => (i === ci ? { ...c, name } : c)));

  const save = async () => {
    setSaving(true);
    const r = await importDishes(businessId, cats).catch(() => ({ ok: false as const, message: "Couldn't add the dishes. Please try again." }));
    setSaving(false);
    if (!r.ok) return showErrorToast("Not added yet", r.message);
    showSuccessToast(`${r.count} ${r.count === 1 ? "dish" : "dishes"} added`, "Add photos any time in each dish's editor.");
    onDone(r.count);
  };

  return (
    <div className="flex max-h-[80vh] flex-col">
      <div className="-mx-6 flex-1 space-y-6 overflow-y-auto px-6 pb-4">
        {notes.length > 0 && (
          <div role="note" className="rounded-2xl border border-warning/40 bg-warning/10 p-4 text-sm">
            <p className="font-medium">Worth a check</p>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-muted-foreground">
              {notes.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          </div>
        )}
        {cats.map((c, ci) => (
          <section key={c.dishes[0]?.key ?? c.name} aria-label={c.name} className="space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <label className="sr-only" htmlFor={`sec-${ci}`}>
                Section name
              </label>
              <Input id={`sec-${ci}`} value={c.name} onChange={(e) => setName(ci, e.target.value)} className="h-10 max-w-xs rounded-full font-semibold" maxLength={40} />
              {c.existingId && <span className="text-sm text-muted-foreground">Adds to a section you already have</span>}
            </div>
            <ul className="space-y-2">
              {c.dishes.map((d) => {
                const noPrice = d.ticked && !d.price.trim();
                return (
                  <li key={d.key} className={cn("rounded-2xl border border-border bg-card p-3", !d.ticked && "opacity-60")}>
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
                      <input
                        type="checkbox"
                        checked={d.ticked}
                        onChange={(e) => setDish(ci, d.key, { ticked: e.target.checked })}
                        aria-label={`Add ${d.title}`}
                        className="mt-3 h-5 w-5 shrink-0 accent-primary"
                      />
                      <div className="grid flex-1 gap-2 sm:grid-cols-[1fr_8rem]">
                        <Input value={d.title} onChange={(e) => setDish(ci, d.key, { title: e.target.value })} aria-label="Dish name" maxLength={80} className="h-10 rounded-full" />
                        <div>
                          <Input
                            value={d.price}
                            onChange={(e) => setDish(ci, d.key, { price: e.target.value })}
                            aria-label={`Price of ${d.title}`}
                            aria-invalid={noPrice}
                            inputMode="decimal"
                            placeholder="Price"
                            className={cn("h-10 rounded-full tabular-nums", noPrice && "border-destructive focus-visible:ring-destructive")}
                          />
                          {noPrice && <p className="mt-1 px-3 text-xs text-destructive">Add a price</p>}
                        </div>
                        <Input
                          value={d.description}
                          onChange={(e) => setDish(ci, d.key, { description: e.target.value })}
                          aria-label={`Description of ${d.title}`}
                          placeholder="Description (optional)"
                          maxLength={600}
                          className="h-10 rounded-full sm:col-span-2"
                        />
                        {(d.options.length > 0 || d.flags.some((f) => FLAG[f])) && (
                          <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
                            {d.options.length > 0 && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-muted py-1 pl-3 pr-1 text-xs">
                                {optionLine(d)}
                                <button
                                  type="button"
                                  onClick={() => setDish(ci, d.key, { options: [] })}
                                  aria-label={`Drop the options for ${d.title}`}
                                  className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-background"
                                >
                                  <X className="h-3.5 w-3.5" aria-hidden />
                                </button>
                              </span>
                            )}
                            {d.flags
                              .filter((f) => FLAG[f])
                              .map((f) => (
                                <span key={f} className="rounded-full bg-warning/15 px-3 py-1 text-xs font-medium">
                                  {f === "duplicate" && d.sameAs ? `Already on your menu as ${d.sameAs}` : FLAG[f]}
                                </span>
                              ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
      <div className="-mx-6 flex flex-col-reverse gap-2 border-t border-border px-6 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <Button variant="outline" className="rounded-full" onClick={onBack} disabled={saving}>
          Try other files
        </Button>
        <div className="flex flex-col items-stretch gap-1 sm:items-end">
          {missing > 0 && <p className="text-sm text-destructive">{missing === 1 ? "1 dish needs a price" : `${missing} dishes need a price`}, or untick {missing === 1 ? "it" : "them"}.</p>}
          <Button className="h-11 rounded-full px-6" onClick={save} disabled={saving || !ticked.length || missing > 0}>
            {saving ? <Busy>Adding…</Busy> : `Add ${ticked.length} ${ticked.length === 1 ? "dish" : "dishes"}`}
          </Button>
        </div>
      </div>
    </div>
  );
}
