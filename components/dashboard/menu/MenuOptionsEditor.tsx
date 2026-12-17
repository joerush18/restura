"use client";

import { Plus, Trash2 } from "lucide-react";
import { Button } from "@restura/components/ui/button";
import { Input } from "@restura/components/ui/input";
import { Switch } from "@restura/components/ui/switch";
import { parseGroups, type OptionGroup } from "@restura/lib/menu/options";

/** Editor rows keep price as typed text; it's checked by cleanGroups on save. */
export type DraftChoice = { id: string; name: string; price: string; isAvailable: boolean };
export type DraftGroup = { id: string; name: string; min: number; max: number; choices: DraftChoice[] };

const newId = () => Math.random().toString(36).slice(2, 10);
const blankChoice = (): DraftChoice => ({ id: newId(), name: "", price: "0", isAvailable: true });

export const toDraft = (json: unknown): DraftGroup[] =>
  parseGroups(json).map((g: OptionGroup) => ({
    ...g,
    choices: g.choices.map((c) => ({ ...c, price: String(c.price), isAvailable: c.isAvailable !== false })),
  }));

type Kind = "one-required" | "one-optional" | "many";
const kindOf = (g: DraftGroup): Kind => (g.max > 1 ? "many" : g.min >= 1 ? "one-required" : "one-optional");

const field = "h-10 rounded-xl border border-input bg-background px-3 text-sm";

export default function MenuOptionsEditor({
  groups,
  onChange,
  copySources,
}: {
  groups: DraftGroup[];
  onChange: (groups: DraftGroup[]) => void;
  copySources: { id: string; title: string; options: unknown }[];
}) {
  const setGroup = (gid: string, patch: Partial<DraftGroup>) =>
    onChange(groups.map((g) => (g.id === gid ? { ...g, ...patch } : g)));
  const setChoice = (g: DraftGroup, cid: string, patch: Partial<DraftChoice>) =>
    setGroup(g.id, { choices: g.choices.map((c) => (c.id === cid ? { ...c, ...patch } : c)) });

  const setKind = (g: DraftGroup, kind: Kind) => {
    if (kind === "one-required") setGroup(g.id, { min: 1, max: 1 });
    else if (kind === "one-optional") setGroup(g.id, { min: 0, max: 1 });
    else setGroup(g.id, { min: 0, max: Math.max(2, g.choices.length) });
  };

  const copyFrom = (id: string) => {
    const src = copySources.find((s) => s.id === id);
    if (!src) return;
    // Fresh ids so the copy is independent of the source dish.
    const copied = toDraft(src.options).map((g) => ({ ...g, id: newId(), choices: g.choices.map((c) => ({ ...c, id: newId() })) }));
    onChange([...groups, ...copied]);
  };

  return (
    <section aria-labelledby="options-heading" className="space-y-4 rounded-2xl border border-border p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 id="options-heading" className="font-semibold">
            Options
          </h3>
          <p className="text-sm text-muted-foreground">Sizes, spice levels, extras. Prices are added to the dish price.</p>
        </div>
        {copySources.length > 0 && (
          <select
            aria-label="Copy options from another dish"
            className={field}
            value=""
            onChange={(e) => copyFrom(e.target.value)}
          >
            <option value="">Copy options from…</option>
            {copySources.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
        )}
      </div>

      {groups.map((g, gi) => (
        <fieldset key={g.id} className="space-y-3 rounded-xl bg-muted/50 p-3">
          <legend className="sr-only">Option group {gi + 1}</legend>
          <div className="flex flex-wrap items-center gap-2">
            <Input
              aria-label="Group name"
              placeholder="e.g. Size"
              value={g.name}
              onChange={(e) => setGroup(g.id, { name: e.target.value })}
              className="h-10 min-w-0 flex-1 rounded-xl"
            />
            <select aria-label="How many can be chosen" className={field} value={kindOf(g)} onChange={(e) => setKind(g, e.target.value as Kind)}>
              <option value="one-required">Pick one · required</option>
              <option value="one-optional">Pick one · optional</option>
              <option value="many">Pick several</option>
            </select>
            {kindOf(g) === "many" && (
              <label className="flex items-center gap-2 text-sm">
                up to
                <Input
                  type="number"
                  min={2}
                  max={g.choices.length}
                  value={g.max}
                  onChange={(e) => setGroup(g.id, { max: Math.max(1, Number(e.target.value) || 1) })}
                  className="h-10 w-16 rounded-xl"
                />
              </label>
            )}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Remove ${g.name || "this group"}`}
              onClick={() => onChange(groups.filter((x) => x.id !== g.id))}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>

          <ul className="space-y-2">
            {g.choices.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center gap-2">
                <Input
                  aria-label="Choice name"
                  placeholder="e.g. Large"
                  value={c.name}
                  onChange={(e) => setChoice(g, c.id, { name: e.target.value })}
                  className="h-10 min-w-0 flex-1 rounded-xl bg-background"
                />
                <label className="flex items-center gap-1 text-sm text-muted-foreground">
                  +$
                  <Input
                    aria-label={`Extra price for ${c.name || "this choice"}`}
                    inputMode="decimal"
                    value={c.price}
                    onChange={(e) => setChoice(g, c.id, { price: e.target.value })}
                    className="h-10 w-20 rounded-xl bg-background"
                  />
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <Switch
                    checked={c.isAvailable}
                    onCheckedChange={(v) => setChoice(g, c.id, { isAvailable: v })}
                    aria-label={`${c.name || "This choice"} available`}
                  />
                  {c.isAvailable ? "Available" : "Sold out"}
                </label>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Remove ${c.name || "this choice"}`}
                  disabled={g.choices.length === 1}
                  onClick={() => setGroup(g.id, { choices: g.choices.filter((x) => x.id !== c.id) })}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </li>
            ))}
          </ul>
          <Button type="button" variant="outline" size="sm" className="rounded-full" onClick={() => setGroup(g.id, { choices: [...g.choices, blankChoice()] })}>
            <Plus className="mr-1 h-4 w-4" aria-hidden />
            Add choice
          </Button>
        </fieldset>
      ))}

      <Button
        type="button"
        variant="outline"
        className="rounded-full"
        onClick={() => onChange([...groups, { id: newId(), name: "", min: 1, max: 1, choices: [blankChoice(), blankChoice()] }])}
      >
        <Plus className="mr-2 h-4 w-4" aria-hidden />
        Add option group
      </Button>
    </section>
  );
}
