import React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import SectionHeading from "./SectionHeading";

/** Home-page band that sends guests to the reserve and order pages. */
export default function TwoWays({
  base,
  todayHours,
}: {
  base: string;
  todayHours?: { start: string; end: string } | null;
}) {
  const ways = [
    {
      href: `${base}/reserve`,
      kicker: "Eat in",
      title: "Book a",
      accent: "table.",
      note: todayHours ? `Open today ${todayHours.start}–${todayHours.end}` : "Pick a day that suits you",
      tone: "bg-night text-night-foreground",
      muted: "text-night-muted",
      ring: "border-night-foreground/25 group-hover:bg-night-foreground group-hover:text-night",
    },
    {
      href: `${base}/order`,
      kicker: "Eat anywhere",
      title: "Order",
      accent: "online.",
      note: "Dine-in · Pickup · Delivery",
      tone: "bg-primary text-primary-foreground",
      muted: "text-primary-foreground/80",
      ring: "border-primary-foreground/30 group-hover:bg-primary-foreground group-hover:text-primary",
    },
  ];

  return (
    <section id="visit-us" className="scroll-mt-20 py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <SectionHeading index="05" eyebrow="Join us" title="Two ways to" accent="eat with us." />
        <div className="mt-14 grid gap-4 md:grid-cols-2">
          {ways.map((w) => (
            <Link
              key={w.href}
              href={w.href}
              className={`group relative flex min-h-[22rem] flex-col justify-between overflow-hidden rounded-[2rem] p-8 transition-transform duration-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background motion-safe:hover:-translate-y-1 sm:p-12 ${w.tone}`}
            >
              <div className="flex items-start justify-between gap-6">
                <p className={`text-xs font-semibold uppercase tracking-[0.3em] ${w.muted}`}>{w.kicker}</p>
                <span
                  className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full border transition-colors duration-300 ${w.ring}`}
                  aria-hidden
                >
                  <ArrowUpRight className="h-6 w-6 transition-transform duration-300 group-hover:rotate-45" />
                </span>
              </div>
              <div>
                <p className="font-display text-6xl font-semibold leading-[0.9] tracking-tight sm:text-7xl">
                  {w.title}
                  <br />
                  <span className="italic">{w.accent}</span>
                </p>
                <p className={`mt-6 text-sm ${w.muted}`}>{w.note}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
