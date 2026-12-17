"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { Clock } from "lucide-react";
import { cn } from "@restura/lib/utils";
import { useCart } from "@restura/components/restaurant/CartProvider";
import AddToCartButton from "./AddToCartButton";
import Checkout, { type ClubCheckout } from "./Checkout";
import type { Dish } from "./FeaturedDish";

type Category = { id: string; title: string; description: string; menues: Dish[] };

const price = (p: string) => `$${Number(p).toFixed(2)}`;

/** Order page: every section of the menu in one scroll, with the checkout beside it. */
export default function OrderMenu({
  business,
  base,
  categories,
  tables,
  presetTable,
  dealsOn = false,
  club = null,
  dineIn = true,
  dealBadges = {},
}: {
  business: { id: string; name: string | null; acceptingOrders: boolean; stripeReady: boolean; payments: boolean };
  base: string;
  categories: Category[];
  tables: { id: string; name: string }[];
  presetTable: string | null;
  dealsOn?: boolean;
  club?: ClubCheckout | null;
  dineIn?: boolean;
  /** Dish id → deal text shown beside the dish ("Buy 2 get 1 free"). */
  dealBadges?: Record<string, string>;
}) {
  const sections = useMemo(() => categories.filter((c) => c.menues.length > 0), [categories]);
  const [active, setActive] = useState(sections[0]?.id ?? "");
  const { getItemCount, getTotal } = useCart();
  const count = getItemCount();
  const [highlight, setHighlight] = useState<string | null>(null);

  // Arriving from "Order this" on the home page: scroll to and mark that dish.
  useEffect(() => {
    const id = window.location.hash.startsWith("#dish-") ? window.location.hash.slice(1) : null;
    if (!id) return;
    setHighlight(id);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    requestAnimationFrame(() =>
      document.getElementById(id)?.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" }),
    );
  }, []);

  // Highlight the section currently in view in the category bar.
  useEffect(() => {
    const els = sections.map((c) => document.getElementById(`section-${c.id}`)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id.replace("section-", ""));
      },
      { rootMargin: "-30% 0px -60% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [sections]);

  if (sections.length === 0) {
    return (
      <p className="mx-auto mt-16 max-w-7xl px-5 pb-32 font-display text-3xl italic text-muted-foreground sm:px-8">
        The menu is being written. Check back soon.
      </p>
    );
  }

  return (
    <div className="mx-auto grid max-w-7xl grid-cols-1 gap-14 px-5 pb-32 sm:px-8 lg:grid-cols-12">
      <div className="lg:col-span-7 xl:col-span-8">
        {/* Category bar */}
        <nav
          aria-label="Menu sections"
          className="sticky top-[4.25rem] z-30 -mx-5 border-b border-foreground/10 bg-background/90 px-5 backdrop-blur-md sm:mx-0 sm:px-0"
        >
          <div className="flex gap-6 overflow-x-auto py-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {sections.map((c) => (
              <a
                key={c.id}
                href={`#section-${c.id}`}
                aria-current={active === c.id ? "true" : undefined}
                className={cn(
                  "relative shrink-0 py-1 text-sm font-semibold transition-colors after:absolute after:-bottom-[17px] after:left-0 after:h-0.5 after:bg-primary after:transition-all",
                  active === c.id ? "text-foreground after:w-full" : "text-muted-foreground after:w-0 hover:text-foreground",
                )}
              >
                {c.title}
              </a>
            ))}
          </div>
        </nav>

        {sections.map((c, ci) => (
          <section key={c.id} id={`section-${c.id}`} aria-labelledby={`h-${c.id}`} className="scroll-mt-36 pt-14">
            <div className="flex items-baseline gap-4">
              <span className="font-display text-sm italic text-primary" aria-hidden>
                {String(ci + 1).padStart(2, "0")}
              </span>
              <h2 id={`h-${c.id}`} className="text-4xl font-semibold tracking-tight">
                {c.title}
              </h2>
            </div>
            {c.description && <p className="mt-3 max-w-xl text-muted-foreground">{c.description}</p>}

            <ul className="mt-6">
              {c.menues.map((item) => {
                const soldOut = item.isAvailable === false;
                return (
                  <li
                    key={item.id}
                    id={`dish-${item.id}`}
                    className={cn(
                      "flex scroll-mt-40 gap-5 border-b border-foreground/10 py-6 transition-[padding,box-shadow] duration-500",
                      highlight === `dish-${item.id}` && "pl-4 shadow-[inset_3px_0_0_hsl(var(--primary))]",
                      soldOut && "opacity-55",
                    )}
                  >
                    {item.image && (
                      <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-muted sm:h-28 sm:w-28">
                        <Image src={item.image} alt={item.title} fill sizes="112px" className="object-cover" />
                      </div>
                    )}
                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex items-end gap-3">
                        <h3 className="text-xl font-semibold leading-tight sm:text-2xl">{item.title}</h3>
                        {dealBadges[item.id] && (
                          <span className="mb-1 shrink-0 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">{dealBadges[item.id]}</span>
                        )}
                        <span className="menu-leader mb-1.5 h-1 min-w-6 flex-1" aria-hidden />
                        <span className="font-display text-xl font-semibold tabular-nums sm:text-2xl">{price(item.price)}</span>
                      </div>
                      {item.description && (
                        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{item.description}</p>
                      )}
                      <div className="mt-auto flex items-center justify-between gap-3 pt-3">
                        {item.preparationTime ? (
                          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                            <Clock className="h-3.5 w-3.5" aria-hidden />
                            {item.preparationTime} min
                          </span>
                        ) : (
                          <span />
                        )}
                        <AddToCartButton dish={item} variant="compact" />
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>

      <aside id="checkout" aria-label="Your order" className="scroll-mt-24 lg:col-span-5 xl:col-span-4">
        <div className="lg:sticky lg:top-28">
          <Checkout business={business} base={base} tables={tables} presetTable={presetTable} dealsOn={dealsOn} club={club} dineIn={dineIn} />
        </div>
      </aside>

      {/* Mobile: jump to the checkout once something is in the order */}
      <div
        className={cn(
          "fixed inset-x-0 bottom-5 z-40 flex justify-center px-5 transition-all duration-300 lg:hidden",
          count > 0 ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-6 opacity-0",
        )}
      >
        <a
          href="#checkout"
          tabIndex={count > 0 ? 0 : -1}
          className="flex h-14 w-full max-w-md items-center justify-between gap-4 rounded-full bg-foreground pl-6 pr-2 text-background shadow-elevated"
        >
          <span className="text-sm">
            <span className="font-bold tabular-nums">{count}</span> {count === 1 ? "item" : "items"}
            <span className="mx-2 text-background/40">·</span>
            <span className="font-bold tabular-nums">${getTotal().toFixed(2)}</span>
          </span>
          <span className="inline-flex h-10 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">
            Checkout
          </span>
        </a>
      </div>
    </div>
  );
}
