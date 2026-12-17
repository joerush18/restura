"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { cn } from "@restura/lib/utils";
import { showErrorToast, showSuccessToast } from "@restura/lib/utils/toast-utils";
import { setDineInPayment } from "@restura/actions/bills/action";

type Value = "AT_END" | "ON_ORDER";
const OPTIONS: { value: Value; title: string; hint: string }[] = [
  { value: "AT_END", title: "Pay at the end", hint: "Every round goes on the table's bill. Settle it once, before the guests leave." },
  { value: "ON_ORDER", title: "Pay when ordering", hint: "Guests pay at the counter for each order, before it's made." },
];

/** How dine-in guests pay: one bill at the end, or each order when it's placed. */
export default function DineInPaymentSetting({ businessId, initial }: { businessId: string; initial: Value }) {
  const [value, setValue] = useState<Value>(initial);
  const [saving, setSaving] = useState(false);

  const choose = async (v: Value) => {
    if (v === value || saving) return;
    const before = value;
    setValue(v);
    setSaving(true);
    try {
      await setDineInPayment(businessId, v);
      showSuccessToast("Saved", v === "AT_END" ? "Tables now pay at the end." : "Tables now pay when ordering.");
    } catch {
      setValue(before);
      showErrorToast("Couldn't save", "Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section aria-labelledby="dine-in-payment" className="space-y-3">
      <div>
        <h3 id="dine-in-payment" className="font-semibold">Dine-in payment</h3>
        <p className="text-sm text-muted-foreground">How tables and walk-ins pay. Pickup and delivery are always paid online.</p>
      </div>
      <div role="radiogroup" aria-labelledby="dine-in-payment" className="grid gap-3 sm:grid-cols-2">
        {OPTIONS.map((o) => {
          const on = value === o.value;
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={on}
              disabled={saving}
              onClick={() => choose(o.value)}
              className={cn(
                "flex items-start gap-3 rounded-2xl border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-70",
                on ? "border-primary bg-primary/5" : "border-border hover:bg-muted",
              )}
            >
              <span className={cn("mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border", on ? "border-primary bg-primary text-primary-foreground" : "border-border")}>
                {on && <Check className="h-3 w-3" aria-hidden />}
              </span>
              <span>
                <span className="block font-medium">{o.title}</span>
                <span className="block text-sm text-muted-foreground">{o.hint}</span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
