"use client";

import Link from "next/link";
import { Sparkles } from "lucide-react";
import useBusiness from "@restura/hooks/useBusiness";
import { usePlan } from "@restura/components/dashboard/plan/PlanProvider";
import { cn } from "@restura/lib/utils";

/** A thin bar during the Pro trial or the grace period after Pro ends. */
export default function PlanBanner() {
  const { businessId: restaurantId } = useBusiness();
  const { tier, daysLeft, hasEndDate } = usePlan();
  if (!hasEndDate || daysLeft === null || tier === "FREE") return null;
  if (tier === "PRO" && daysLeft > 14) return null; // only near the end
  const days = `${daysLeft} ${daysLeft === 1 ? "day" : "days"}`;
  const grace = tier === "PRO_GRACE";
  return (
    <Link
      href={`/${restaurantId}/settings/plan`}
      className={cn(
        "mb-6 flex items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-center text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        grace ? "bg-warning/10 text-warning hover:bg-warning/15" : "bg-highlight/10 text-highlight hover:bg-highlight/15"
      )}
    >
      <Sparkles className="h-4 w-4 shrink-0" aria-hidden />
      {grace ? `Your Pro plan has ended — Pro features lock in ${days}.` : `Pro — ${days} left.`}
      <span className="underline underline-offset-4">See plans</span>
    </Link>
  );
}
