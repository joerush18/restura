"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, ShoppingBag, X } from "lucide-react";
import { cn } from "@restura/lib/utils";
import { useCart } from "@restura/components/restaurant/CartProvider";

export default function StorefrontHeader({
  business,
  base,
  club = null,
  ordering = true,
}: {
  business: { name: string | null };
  base: string;
  /** The restaurant's club is open: "Join the club", or the member's name when signed in. */
  club?: { label: string } | null;
  /** False until the restaurant can take online orders (Stripe connected): no Order button. */
  ordering?: boolean;
}) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { getItemCount } = useCart();
  const count = getItemCount();

  const LINKS = [
    { href: `${base}#menu`, label: "Menu" },
    { href: `${base}#story`, label: "Story" },
    { href: `${base}#reviews`, label: "Reviews" },
    { href: `${base}#contact`, label: "Visit" },
    { href: `${base}/reserve`, label: "Book a table", page: true },
    ...(club ? [{ href: `${base}/club`, label: club.label, page: true }] : []),
  ];

  // Close the mobile menu after navigating.
  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const onOrderPage = pathname === `${base}/order`;
  const cartButton = (
        <Link
          href={`${base}/order`}
          aria-current={onOrderPage ? "page" : undefined}
          className="relative inline-flex h-11 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-semibold text-background transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          aria-label={`Order online, ${count} ${count === 1 ? "item" : "items"} in your order`}
        >
          <ShoppingBag className="h-4 w-4" aria-hidden />
          <span className="hidden sm:inline">Order</span>
          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-background px-1.5 text-[11px] font-bold tabular-nums text-foreground">
            {count}
          </span>
        </Link>
  );

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-all duration-300",
        scrolled
          ? "border-b border-border/70 bg-background/85 py-3 backdrop-blur-md"
          : "bg-transparent py-5",
      )}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-5 sm:px-8">
        <Link
          href={base}
          className="flex min-w-0 items-center gap-3 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-foreground/80 font-display text-lg italic">
            {(business.name || "R").charAt(0).toUpperCase()}
          </span>
          <span className="truncate font-display text-xl font-semibold tracking-tight">
            {business.name || "Restaurant"}
          </span>
        </Link>

        <nav aria-label="Sections" className="hidden items-center gap-8 lg:flex">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={l.page && pathname === l.href ? "page" : undefined}
              className="relative text-sm font-medium text-foreground/75 transition-colors after:absolute after:-bottom-1 after:left-0 after:h-px after:w-0 after:bg-primary after:transition-all hover:text-foreground hover:after:w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {ordering && cartButton}
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-foreground/20 lg:hidden"
            aria-expanded={open}
            aria-controls="storefront-mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <nav
          id="storefront-mobile-nav"
          aria-label="Sections"
          className="mx-5 mt-3 rounded-3xl border border-border bg-card p-3 shadow-elevated lg:hidden"
        >
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className="flex h-12 items-center rounded-2xl px-4 font-display text-xl transition-colors hover:bg-muted"
            >
              {l.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
