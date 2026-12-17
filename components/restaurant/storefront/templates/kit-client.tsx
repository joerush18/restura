"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useCart } from "@restura/components/restaurant/CartProvider";
import { cn } from "@restura/lib/utils";

/** Category tabs over server-rendered panels (children, in the same order as tabs). */
export function TabbedMenu({
  tabs,
  children,
  listClass,
  tabClass,
  activeClass,
  idleClass,
}: {
  tabs: { id: string; title: string }[];
  children: React.ReactNode[];
  listClass?: string;
  tabClass: string;
  activeClass: string;
  idleClass: string;
}) {
  const [active, setActive] = useState(0);
  if (tabs.length < 2) return <>{children}</>;
  return (
    <>
      <div role="tablist" aria-label="Menu sections" className={cn("flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none]", listClass)}>
        {tabs.map((t, i) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={i === active}
            aria-controls={`panel-${t.id}`}
            onClick={() => setActive(i)}
            className={cn(tabClass, i === active ? activeClass : idleClass)}
          >
            {t.title}
          </button>
        ))}
      </div>
      {children.map((panel, i) => (
        <div key={tabs[i].id} role="tabpanel" id={`panel-${tabs[i].id}`} aria-labelledby={`tab-${tabs[i].id}`} hidden={i !== active}>
          {panel}
        </div>
      ))}
    </>
  );
}

/** The guest's live basket: lines, total and the way to check out. Empty: an invitation to order. */
export function LiveBasket({
  orderHref,
  empty,
  className,
  lineClass,
  totalClass,
  buttonClass,
  cta = "Check out",
  max = 4,
}: {
  orderHref: string;
  empty: React.ReactNode;
  className?: string;
  lineClass?: string;
  totalClass?: string;
  buttonClass: string;
  cta?: string;
  max?: number;
}) {
  const { cart, getTotal } = useCart();
  if (!cart.length) return <div className={className}>{empty}</div>;
  const rest = cart.length - max;
  return (
    <div className={className}>
      <ul className="space-y-2">
        {cart.slice(0, max).map((l) => (
          <li key={l.id} className={cn("flex items-baseline justify-between gap-4", lineClass)}>
            <span className="min-w-0 break-words">
              {l.quantity} × {l.name}
              {l.optionLabel && <span className="block text-sm opacity-70">{l.optionLabel}</span>}
            </span>
            <span className="shrink-0 tabular-nums">${(l.price * l.quantity).toFixed(2)}</span>
          </li>
        ))}
        {rest > 0 && <li className={cn("opacity-70", lineClass)}>and {rest} more</li>}
      </ul>
      <div className={cn("mt-4 flex items-baseline justify-between", totalClass)}>
        <span>Total</span>
        <span className="tabular-nums">${getTotal().toFixed(2)}</span>
      </div>
      <Link href={orderHref} className={buttonClass}>
        {cta}
      </Link>
    </div>
  );
}

/** A bar fixed to the bottom once the basket has something in it. */
export function BasketBar({ orderHref, className, buttonClass }: { orderHref: string; className: string; buttonClass: string }) {
  const { getItemCount, getTotal } = useCart();
  const n = getItemCount();
  if (!n) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center px-4">
      <div className={cn("pointer-events-auto flex w-full max-w-md items-center justify-between gap-4", className)}>
        <span className="tabular-nums">
          {n} {n === 1 ? "item" : "items"}, ${getTotal().toFixed(2)}
        </span>
        <Link href={orderHref} className={buttonClass}>
          Check out
        </Link>
      </div>
    </div>
  );
}
