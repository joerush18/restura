"use client";

import React, { useMemo, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@restura/components/ui/dialog";
import { cn } from "@restura/lib/utils";
import { optionSummary, priceChoices, type OptionGroup, type Selection } from "@restura/lib/menu/options";
import type { CartChoice } from "@restura/components/restaurant/CartProvider";

const money = (n: number) => `$${n.toFixed(2)}`;

const rule = (g: OptionGroup) =>
  g.max === 1 ? (g.min ? "Required · choose 1" : "Optional · choose 1") : `Optional · up to ${g.max}`;

/** Choose size / spice / extras for one dish, then add it as its own cart line. */
export default function DishOptionsDialog({
  dish,
  open,
  onOpenChange,
  onAdd,
}: {
  dish: { id: string; title: string; price: string; description?: string; options: OptionGroup[] };
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdd: (choice: CartChoice) => void;
}) {
  // Start with the first available choice of each required group picked.
  const initial = (): Selection =>
    Object.fromEntries(
      dish.options
        .filter((g) => g.min > 0)
        .map((g) => [g.id, g.choices.filter((c) => c.isAvailable !== false).slice(0, g.min).map((c) => c.id)])
    );
  const [sel, setSel] = useState<Selection>(initial);
  const [note, setNote] = useState("");

  const result = useMemo(() => {
    try {
      return { ...priceChoices(dish.options, sel), problem: "" };
    } catch (e) {
      return { extra: 0, chosen: [], problem: (e as Error).message };
    }
  }, [dish.options, sel]);
  const unit = Number(dish.price) + result.extra;

  const toggle = (g: OptionGroup, choiceId: string) => {
    const now = sel[g.id] ?? [];
    let next: string[];
    if (now.includes(choiceId)) next = g.min === 1 && g.max === 1 ? now : now.filter((x) => x !== choiceId);
    else if (g.max === 1) next = [choiceId];
    else next = now.length < g.max ? [...now, choiceId] : now;
    setSel({ ...sel, [g.id]: next });
  };

  const add = () => {
    if (result.problem) return;
    const cleanNote = note.trim().slice(0, 140);
    onAdd({ options: sel, note: cleanNote, label: optionSummary(result.chosen, cleanNote), unitPrice: unit });
    onOpenChange(false);
    setSel(initial());
    setNote("");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-1.5rem)] gap-0 overflow-y-auto rounded-3xl p-0 sm:max-w-lg">
        <div className="space-y-1 p-6 pb-2">
          <DialogTitle className="font-display text-3xl font-semibold leading-tight">{dish.title}</DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            {dish.description ? `${dish.description} · ` : ""}from {money(Number(dish.price))}
          </DialogDescription>
        </div>

        <div className="space-y-6 px-6 py-4">
          {dish.options.map((g) => {
            const picked = sel[g.id] ?? [];
            const full = g.max > 1 && picked.length >= g.max;
            return (
              <fieldset key={g.id}>
                <legend className="flex w-full items-baseline justify-between gap-3">
                  <span className="text-lg font-semibold">{g.name}</span>
                  <span className="text-xs uppercase tracking-wider text-muted-foreground">{rule(g)}</span>
                </legend>
                <div className="mt-2 divide-y divide-foreground/10 rounded-2xl border border-foreground/10">
                  {g.choices.map((c) => {
                    const soldOut = c.isAvailable === false;
                    const on = picked.includes(c.id);
                    return (
                      <label
                        key={c.id}
                        className={cn(
                          "flex min-h-12 cursor-pointer items-center gap-3 px-4 py-2 text-sm",
                          (soldOut || (full && !on)) && "cursor-not-allowed opacity-50"
                        )}
                      >
                        <input
                          type={g.min === 1 && g.max === 1 ? "radio" : "checkbox"}
                          name={`${dish.id}-${g.id}`}
                          checked={on}
                          disabled={soldOut || (full && !on)}
                          onChange={() => toggle(g, c.id)}
                          className="h-5 w-5 accent-[hsl(var(--primary))]"
                        />
                        <span className="flex-1 font-medium">{c.name}</span>
                        <span className="tabular-nums text-muted-foreground">
                          {soldOut ? "Sold out" : c.price ? `+${money(c.price)}` : ""}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            );
          })}

          <label className="block">
            <span className="text-lg font-semibold">Note for the kitchen</span>
            <span className="ml-2 text-xs uppercase tracking-wider text-muted-foreground">Optional</span>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={140}
              rows={2}
              placeholder="e.g. no onions"
              className="mt-2 w-full resize-none rounded-2xl border border-foreground/10 bg-background p-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </label>
        </div>

        <div className="sticky bottom-0 border-t border-foreground/10 bg-background/95 p-4 backdrop-blur">
          {result.problem && (
            <p className="mb-2 text-center text-sm text-destructive" role="status">
              {result.problem}
            </p>
          )}
          <button
            type="button"
            onClick={add}
            disabled={!!result.problem}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-foreground text-sm font-semibold text-background transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
          >
            Add to order · <span className="tabular-nums">{money(unit)}</span>
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
