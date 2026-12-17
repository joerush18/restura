"use client";

import { useState } from "react";
import { Check, Sparkles } from "lucide-react";
import { Button } from "@restura/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@restura/components/ui/dialog";
import { Textarea } from "@restura/components/ui/textarea";
import Busy from "@restura/components/custom/Busy";
import { usePlan } from "@restura/components/dashboard/plan/PlanProvider";
import { requestUpgrade } from "@restura/actions/plan/action";
import { showErrorToast, showSuccessToast } from "@restura/lib/utils/toast-utils";
import { cn } from "@restura/lib/utils";

const FREE = [
  "Your restaurant website",
  "Online orders: pickup, delivery and dine-in",
  "Table bookings",
  "Kitchen board and printable receipts",
  "Menu, dishes and categories",
  "Notifications with sound and ⌘K search",
  "Reviews",
  "Order and booking emails to guests",
];

const PRO_NOW = [
  "Everything in Free",
  "Analytics and spreadsheet export",
  "Customers list: your regulars at a glance",
  "Floor plan, timeline and table QR ordering",
  "Booking reminders and \"How was it?\" emails",
  "Every theme and colour, no Restura branding",
];

const PRO_SOON = [
  "Deals and discount codes",
  "Photo gallery and Stories (blog & events)",
  "Social post maker",
  "Win back unhappy guests",
  "\"Your usual?\" one-tap reorder",
  "Table tab and split bill",
  "Live \"how busy\" and waitlist",
  "Staff accounts",
];

const fmt = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

export default function PlanPage({ businessId, planUntil, aiLines }: { businessId: string; planUntil: string | null; aiLines: string[] }) {
  const { tier, daysLeft } = usePlan();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  const isPro = tier !== "FREE";
  const status =
    tier === "FREE"
      ? "You're on Free."
      : tier === "PRO_GRACE"
        ? `Your Pro plan ended on ${fmt(planUntil!)}. Pro features lock in ${daysLeft} ${daysLeft === 1 ? "day" : "days"}.`
        : planUntil
          ? `Pro until ${fmt(planUntil)} — ${daysLeft} ${daysLeft === 1 ? "day" : "days"} left.`
          : "You're on Pro.";

  const send = async () => {
    setSending(true);
    try {
      const res = await requestUpgrade(businessId, message);
      if (res.ok) {
        showSuccessToast("Request sent", "We'll get back to you by email, usually within a day.");
        setOpen(false);
        setMessage("");
      } else showErrorToast("Couldn't send", res.error ?? "Please try again.");
    } catch {
      showErrorToast("Couldn't send", "Please try again.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <div
        className={cn(
          "flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-5 shadow-soft md:p-6",
          isPro ? "border-highlight/30 bg-highlight/5" : "border-border bg-card"
        )}
      >
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Current plan</p>
          <p className="mt-1 flex items-center gap-2 text-2xl font-bold">
            {isPro && <Sparkles className="h-5 w-5 text-highlight" aria-hidden />}
            {isPro ? "Pro" : "Free"}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">{status}</p>
          {aiLines.map((l) => (
            <p key={l} className="mt-1 text-sm text-muted-foreground">
              {l}
            </p>
          ))}
        </div>
        <Button type="button" className="h-11 rounded-full px-6" onClick={() => setOpen(true)}>
          {isPro && tier === "PRO" && !planUntil ? "Talk to us" : "Talk to us about Pro"}
        </Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section aria-labelledby="plan-free" className="rounded-2xl border border-border bg-card p-5 md:p-6">
          <h3 id="plan-free" className="text-lg font-bold">
            Free
          </h3>
          <p className="text-sm text-muted-foreground">Run your restaurant. No limits on orders or bookings.</p>
          <ul className="mt-4 space-y-2 text-sm">
            {FREE.map((f) => (
              <li key={f} className="flex gap-2">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                {f}
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="plan-pro" className="rounded-2xl border border-highlight/30 bg-card p-5 md:p-6">
          <h3 id="plan-pro" className="flex items-center gap-2 text-lg font-bold">
            Pro <Sparkles className="h-4 w-4 text-highlight" aria-hidden />
          </h3>
          <p className="text-sm text-muted-foreground">Grow your restaurant: more regulars, fewer no-shows, your own brand.</p>
          <ul className="mt-4 space-y-2 text-sm">
            {PRO_NOW.map((f) => (
              <li key={f} className="flex gap-2">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden />
                {f}
              </li>
            ))}
          </ul>
          <p className="mt-5 text-xs font-bold uppercase tracking-wider text-muted-foreground">Coming to Pro</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {PRO_SOON.map((f) => (
              <li key={f} className="rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground">
                {f}
              </li>
            ))}
          </ul>
        </section>
      </div>

      <Dialog open={open} onOpenChange={(o) => !sending && setOpen(o)}>
        <DialogContent className="sm:rounded-2xl">
          <DialogTitle>Talk to us about Pro</DialogTitle>
          <DialogDescription>
            We&apos;ll email you back, usually within a day. Your restaurant&apos;s details are included automatically.
          </DialogDescription>
          <label htmlFor="pro-message" className="text-sm font-medium">
            Anything you&apos;d like us to know? <span className="text-muted-foreground">(optional)</span>
          </label>
          <Textarea
            id="pro-message"
            value={message}
            maxLength={1000}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="e.g. We'd like the floor plan for our Friday nights."
            className="min-h-28 rounded-2xl"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" className="h-10 rounded-full" disabled={sending} onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="button" className="h-10 rounded-full px-5" disabled={sending} onClick={send}>
              {sending ? <Busy>Sending…</Busy> : "Send request"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
