"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";
import { cn } from "@restura/lib/utils";
import SectionHeading from "./SectionHeading";
import type { Dish } from "./FeaturedDish";

type Category = { id: string; title: string; description: string; menues: Dish[] };

const price = (p: string) => `$${Number(p).toFixed(2)}`;

/** The menu as a printed bill of fare for browsing. Ordering happens on the order page. */
export default function EditorialMenu({ base, categories, dealBadges = {} }: { base: string; categories: Category[]; dealBadges?: Record<string, string> }) {
  const withItems = useMemo(() => categories.filter((c) => c.menues.length > 0), [categories]);
  const [active, setActive] = useState<string>(withItems[0]?.id ?? "");
  const current = withItems.find((c) => c.id === active) ?? withItems[0];

  return (
    <section id="menu" className="scroll-mt-20 py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between">
          <SectionHeading
            index="02"
            eyebrow="The menu"
            title="Made today,"
            accent="served warm."
            description="Have a look through. When you're hungry, order online for dine-in, pickup or delivery."
          />
          {withItems.length > 0 && (
            <Link
              href={`${base}/order`}
              className="group inline-flex h-12 shrink-0 items-center gap-2 self-start rounded-full bg-foreground px-6 text-sm font-semibold text-background transition-colors hover:bg-primary lg:self-auto"
            >
              Order from the menu
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
            </Link>
          )}
        </div>

        {withItems.length === 0 ? (
          <p className="mt-16 rounded-3xl border border-dashed border-foreground/25 p-12 text-center text-muted-foreground">
            The menu is being written. Check back soon.
          </p>
        ) : (
          <>
            {/* Category tabs */}
            <div
              role="tablist"
              aria-label="Menu sections"
              className="-mx-5 mt-14 flex gap-2 overflow-x-auto px-5 pb-2 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0"
            >
              {withItems.map((c) => {
                const selected = c.id === current?.id;
                return (
                  <button
                    key={c.id}
                    role="tab"
                    type="button"
                    aria-selected={selected}
                    aria-controls={`menu-panel-${c.id}`}
                    id={`menu-tab-${c.id}`}
                    onClick={() => setActive(c.id)}
                    className={cn(
                      "flex h-11 shrink-0 items-center gap-2 rounded-full border px-5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      selected
                        ? "border-foreground bg-foreground text-background"
                        : "border-foreground/20 hover:border-foreground/60",
                    )}
                  >
                    {c.title}
                    <span className={cn("text-xs tabular-nums", selected ? "text-background/60" : "text-muted-foreground")}>
                      {c.menues.length}
                    </span>
                  </button>
                );
              })}
            </div>

            {current && (
              <div
                role="tabpanel"
                id={`menu-panel-${current.id}`}
                aria-labelledby={`menu-tab-${current.id}`}
                className="mt-12"
              >
                {current.description && (
                  <p className="mb-10 max-w-2xl font-display text-2xl italic text-muted-foreground">
                    {current.description}
                  </p>
                )}
                <ul className="grid gap-x-16 gap-y-2 lg:grid-cols-2">
                  {current.menues.map((item) => {
                    const soldOut = item.isAvailable === false;
                    return (
                      <li
                        key={item.id}
                        className={cn(
                          "group flex gap-5 border-b border-foreground/10 py-6",
                          soldOut && "opacity-55",
                        )}
                      >
                        {item.image && (
                          <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-muted sm:h-24 sm:w-24">
                            <Image
                              src={item.image}
                              alt={item.title}
                              fill
                              sizes="96px"
                              className="object-cover transition-transform duration-500 group-hover:scale-110"
                            />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-end gap-3">
                            <h3 className="text-xl font-semibold leading-tight sm:text-2xl">{item.title}</h3>
                            {dealBadges[item.id] && (
                              <span className="mb-1 shrink-0 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">{dealBadges[item.id]}</span>
                            )}
                            <span className="menu-leader mb-1.5 h-1 min-w-6 flex-1" aria-hidden />
                            <span className="font-display text-xl font-semibold tabular-nums sm:text-2xl">
                              {price(item.price)}
                            </span>
                          </div>
                          {item.description && (
                            <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                              {item.description}
                            </p>
                          )}
                          {(!!item.preparationTime || soldOut) && (
                            <p className="mt-3 flex items-center gap-4 text-xs text-muted-foreground">
                              {!!item.preparationTime && (
                                <span className="inline-flex items-center gap-1.5">
                                  <Clock className="h-3.5 w-3.5" aria-hidden />
                                  {item.preparationTime} min
                                </span>
                              )}
                              {soldOut && <span className="font-semibold uppercase tracking-wider">Sold out</span>}
                            </p>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </>
        )}
      </div>

    </section>
  );
}
