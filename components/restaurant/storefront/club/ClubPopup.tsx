"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, BadgePercent, Gift } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@restura/components/ui/dialog";
import type { StorefrontDeals } from "@restura/services/deal.service";

const HIDE_DAYS = 7;
const key = (businessId: string) => `restura-club-popup:${businessId}`;

/**
 * Shown once, shortly after the home page opens, to guests who aren't signed in to the club:
 * today's deals and an invite to join. Closing it hides it for 7 days on this device.
 */
export default function ClubPopup({
  businessId,
  restaurant,
  clubUrl,
  perks,
  deals,
}: {
  businessId: string;
  restaurant: string;
  clubUrl: string;
  perks: string[];
  deals: StorefrontDeals["banner"];
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      const last = Number(localStorage.getItem(key(businessId)) || 0);
      if (Date.now() - last < HIDE_DAYS * 86_400_000) return;
    } catch {
      return; // storage blocked: never nag on every visit
    }
    // Never cover a conversation the guest already started with the assistant.
    const t = setTimeout(() => !document.getElementById("guest-chat") && setOpen(true), 1500);
    return () => clearTimeout(t);
  }, [businessId]);

  const close = () => {
    setOpen(false);
    try {
      localStorage.setItem(key(businessId), String(Date.now()));
    } catch {
      /* storage blocked */
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && close()}>
      <DialogContent className="w-[calc(100%-2rem)] max-w-md overflow-hidden rounded-[2rem] border-foreground/10 bg-card p-0 [&>button:last-child]:right-5 [&>button:last-child]:top-5 [&>button:last-child]:text-primary-foreground [&>button:last-child]:opacity-90 [&>button:last-child]:bg-transparent [&>button:last-child]:p-1">
        <div className="bg-primary px-8 pb-7 pt-9 text-primary-foreground">
          <Gift className="h-8 w-8" aria-hidden />
          <DialogTitle className="mt-4 font-display text-3xl font-semibold leading-tight">
            Join the {restaurant} <em className="font-normal italic">club</em>
          </DialogTitle>
          <DialogDescription className="mt-2 text-primary-foreground/85">Just your email, no password. Ordering without joining works the same.</DialogDescription>
        </div>
        <div className="space-y-6 px-8 pb-8 pt-6">
          {deals.length > 0 && (
            <section aria-label="Deals">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Deals</p>
              <ul className="mt-2 space-y-2">
                {deals.map((d) => (
                  <li key={d.id} className="flex items-start gap-2 text-sm">
                    <BadgePercent className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                    <span>
                      {!d.name.toLowerCase().includes(d.badge.toLowerCase()) && <span className="font-semibold text-primary">{d.badge} </span>}
                      {d.name}
                      {d.live ? <span className="font-semibold text-primary"> · on now</span> : d.when && <span className="text-muted-foreground"> · {d.when}</span>}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section aria-label="Member perks">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Members get</p>
            <ul className="mt-2 space-y-2">
              {perks.map((p) => (
                <li key={p} className="flex items-start gap-2 text-sm first-letter:uppercase">
                  <Gift className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                  <span className="first-letter:uppercase">{p}</span>
                </li>
              ))}
            </ul>
          </section>
          <div className="flex flex-wrap items-center gap-4">
            <Link
              href={clubUrl}
              onClick={close}
              className="inline-flex h-12 items-center gap-2.5 rounded-full bg-foreground px-7 text-sm font-semibold text-background transition-colors hover:bg-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              Join the club <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <button type="button" onClick={close} className="text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground">
              Maybe later
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
