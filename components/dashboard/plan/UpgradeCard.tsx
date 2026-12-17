"use client";

import Link from "next/link";
import { Check, Sparkles } from "lucide-react";
import useBusiness from "@restura/hooks/useBusiness";
import { FEATURES, type FeatureId } from "@restura/lib/plans/features";
import { cn } from "@restura/lib/utils";

/** Shown in place of a Pro page (or inside a dialog) when the restaurant is on Free. */
export default function UpgradeCard({ feature, className }: { feature: FeatureId; className?: string }) {
  const { businessId: restaurantId } = useBusiness();
  const f = FEATURES.find((x) => x.id === feature)!;
  return (
    <section
      aria-labelledby={`upgrade-${feature}`}
      className={cn("mx-auto max-w-xl rounded-2xl border border-border bg-card p-6 text-center shadow-soft sm:p-8", className)}
    >
      <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-highlight/10 text-highlight">
        <Sparkles className="h-6 w-6" aria-hidden />
      </span>
      <p className="text-xs font-bold uppercase tracking-wider text-highlight">Pro feature</p>
      <h2 id={`upgrade-${feature}`} className="mt-1 text-2xl font-bold">
        {f.name}
      </h2>
      <p className="mt-2 text-muted-foreground">{f.pitch}</p>
      <ul className="mx-auto mt-5 max-w-sm space-y-2 text-left text-sm">
        {f.perks.map((p) => (
          <li key={p} className="flex gap-2">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden />
            {p}
          </li>
        ))}
      </ul>
      <Link
        href={`/${restaurantId}/settings/plan`}
        className="mt-6 inline-flex h-11 items-center justify-center rounded-full bg-primary px-6 font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        Upgrade to Pro
      </Link>
      <p className="mt-3 text-xs text-muted-foreground">Your data is kept and comes back as soon as you upgrade.</p>
    </section>
  );
}
