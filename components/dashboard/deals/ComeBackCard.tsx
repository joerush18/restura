"use client";

import { useState } from "react";
import { Mail } from "lucide-react";
import { Switch } from "@restura/components/ui/switch";
import { Button } from "@restura/components/ui/button";
import { Input } from "@restura/components/ui/input";
import Busy from "@restura/components/custom/Busy";
import { cn } from "@restura/lib/utils";
import { badgeText } from "@restura/lib/deals/rules";
import { showErrorToast, showSuccessToast } from "@restura/lib/utils/toast-utils";
import { saveComeBack, type DealsPage } from "@restura/actions/deals/action";

type CB = DealsPage["comeBack"];
const KINDS = [
  { id: "PERCENT", label: "% off" },
  { id: "AMOUNT", label: "$ off" },
  { id: "FREE_DELIVERY", label: "Free delivery" },
] as const;

/** A one-time "come back" code inside every "How was it?" email. */
export default function ComeBackCard({ businessId, initial }: { businessId: string; initial: CB }) {
  const [v, setV] = useState({ ...initial, value: String(initial.value), days: String(initial.days) });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dirty = v.on !== initial.on || v.kind !== initial.kind || Number(v.value) !== initial.value || Number(v.days) !== initial.days;

  const save = async (next = v) => {
    setSaving(true);
    setError(null);
    try {
      const r = await saveComeBack(businessId, { on: next.on, kind: next.kind, value: Number(next.value), days: Number(next.days) });
      if (r.ok) showSuccessToast(next.on ? "Come-back codes on" : "Come-back codes off", next.on ? "They go out with \"How was it?\" emails." : "");
      else setError(r.error ?? "Couldn't save");
    } catch {
      showErrorToast("Couldn't save", "Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section aria-labelledby="comeback-title" className="rounded-2xl border border-border bg-card p-5 shadow-soft md:p-6">
      <div className="flex items-start gap-4">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-highlight/10 text-highlight">
          <Mail className="h-5 w-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="comeback-title" className="text-lg font-bold">
            Come-back code
          </h2>
          <p className="text-sm text-muted-foreground">
            Every &quot;How was it?&quot; email gets a one-time code for the guest&apos;s next order. Only their email can use it.
          </p>
        </div>
        <Switch
          checked={v.on}
          disabled={saving}
          onCheckedChange={(on) => {
            const next = { ...v, on };
            setV(next);
            save(next);
          }}
          aria-labelledby="comeback-title"
        />
      </div>
      {v.on && (
        <div className="mt-5 space-y-4">
          <div role="group" aria-label="What the code gives" className="flex flex-wrap gap-2">
            {KINDS.map((k) => (
              <button
                key={k.id}
                type="button"
                aria-pressed={v.kind === k.id}
                onClick={() => setV({ ...v, kind: k.id })}
                className={cn(
                  "h-10 rounded-full border px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  v.kind === k.id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background hover:bg-muted",
                )}
              >
                {k.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-end gap-4">
            {v.kind !== "FREE_DELIVERY" && (
              <label className="space-y-1.5">
                <span className="text-sm font-medium">{v.kind === "PERCENT" ? "Percent off" : "Amount off ($)"}</span>
                <Input type="number" min={1} value={v.value} onChange={(e) => setV({ ...v, value: e.target.value })} className="h-10 w-28 rounded-full" />
              </label>
            )}
            <label className="space-y-1.5">
              <span className="text-sm font-medium">Valid for (days)</span>
              <Input type="number" min={1} max={365} value={v.days} onChange={(e) => setV({ ...v, days: e.target.value })} className="h-10 w-28 rounded-full" />
            </label>
            <p className="pb-2 text-sm text-muted-foreground">
              Guests see: <span className="font-semibold text-foreground">{badgeText({ kind: v.kind, value: Number(v.value) || 0, buyQty: null, getQty: null, getPercent: null })} your next order</span>
            </p>
          </div>
          {error && (
            <p role="alert" className="text-sm font-medium text-destructive">
              {error}
            </p>
          )}
          {dirty && (
            <Button type="button" className="h-10 rounded-full px-5" disabled={saving} onClick={() => save()}>
              {saving ? <Busy>Saving…</Busy> : "Save"}
            </Button>
          )}
        </div>
      )}
    </section>
  );
}
