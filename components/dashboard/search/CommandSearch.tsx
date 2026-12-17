"use client";

import { useAccess } from "@restura/components/dashboard/team/AccessProvider";
import { canOpen } from "@restura/lib/team/permissions";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Command } from "cmdk";
import {
  Activity,
  BarChart3,
  Bell,
  Building2,
  CalendarDays,
  CircleSlash,
  Clock,
  LayoutDashboard,
  Mail,
  Palette,
  Plus,
  Receipt,
  Search,
  BadgePercent,
  Crown,
  Sparkles,
  Star,
  Tags,
  UtensilsCrossed,
  CheckCircle2,
  ChefHat,
  Users,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@restura/components/ui/dialog";
import { CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@restura/components/ui/command";
import {
  getPendingOrders,
  searchDashboard,
  setMenuAvailability,
  type SearchResults,
} from "@restura/actions/search/action";
import { normalizeQuery } from "@restura/lib/search/query";
import { showErrorToast, showSuccessToast } from "@restura/lib/utils/toast-utils";

const PAGES = [
  { label: "Dashboard", href: "", icon: LayoutDashboard },
  { label: "Analytics", href: "analytics", icon: BarChart3 },
  { label: "Customers", href: "customers", icon: Users },
  { label: "Reviews", href: "reviews", icon: Star },
  { label: "Orders", href: "orders", icon: Receipt },
  { label: "Bookings", href: "bookings", icon: CalendarDays },
  { label: "Kitchen", href: "kitchen", icon: ChefHat },
  { label: "Floor plan", href: "table-status", icon: Activity },
  { label: "Notifications", href: "notifications", icon: Bell },
  { label: "Categories", href: "categories", icon: Tags },
  { label: "Menu", href: "menues", icon: UtensilsCrossed },
  { label: "Restaurant details", href: "settings", icon: Building2 },
  { label: "Opening hours", href: "settings/hours", icon: Clock },
  { label: "Alerts & sounds", href: "settings/alerts", icon: Bell },
  { label: "Emails", href: "settings/emails", icon: Mail },
  { label: "Deals", href: "deals", icon: BadgePercent },
  { label: "Club", href: "club", icon: Crown },
  { label: "Plan", href: "settings/plan", icon: Sparkles },
  { label: "Appearance", href: "settings/appearance", icon: Palette },
];
const ACTIONS = [
  { label: "New dish", href: "create_menu", icon: Plus },
  { label: "New category", href: "categories", icon: Plus },
  { label: "Today's bookings", href: "bookings", icon: CalendarDays },
];
const EMPTY: SearchResults = { orders: [], bookings: [], menus: [], categories: [] };

const money = (n: number | string) => `$${Number(n).toFixed(2)}`;
const shortDate = (iso: string) => {
  const d = new Date(iso);
  const year = d.getFullYear() === new Date().getFullYear() ? undefined : "numeric";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year });
};
const titleCase = (s: string) => s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, " ");
const shortNumber = (n: string) => n.split("-").pop() ?? n; // ORD-1797…-B90HP9F0B → B90HP9F0B

function Row({ icon: Icon, title, meta, trailing }: { icon: React.ElementType; title: string; meta?: string; trailing?: React.ReactNode }) {
  return (
    <>
      <Icon className="mr-3 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium text-foreground">{title}</span>
        {meta && <span className="block truncate text-xs text-muted-foreground">{meta}</span>}
      </span>
      {trailing}
    </>
  );
}

export default function CommandSearch({ restaurantId }: { restaurantId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const access = useAccess();
  const allowedPage = (href: string) => canOpen(access.permissions, access.owner, href);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResults>(EMPTY);
  const [pending, setPending] = useState<SearchResults["orders"]>([]);
  const [searching, setSearching] = useState(false);
  const latest = useRef(0);

  // ⌘K on Mac, Ctrl+K elsewhere.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!open || !access.has("orders.view")) return;
    getPendingOrders(restaurantId).then(setPending).catch(() => setPending([]));
  }, [open, restaurantId, access]);

  // Debounced server search; only the latest request may update the list.
  useEffect(() => {
    const id = ++latest.current;
    if (!normalizeQuery(query)) {
      setResults(EMPTY);
      setSearching(false);
      return;
    }
    setSearching(true);
    const t = setTimeout(() => {
      searchDashboard(restaurantId, query)
        .then((r) => id === latest.current && setResults(r))
        .catch(() => id === latest.current && setResults(EMPTY))
        .finally(() => id === latest.current && setSearching(false));
    }, 200);
    return () => clearTimeout(t);
  }, [query, restaurantId]);

  const go = (href: string, q?: string) => {
    setOpen(false);
    setQuery("");
    router.push(`/${restaurantId}/${href}${q ? `?q=${encodeURIComponent(q)}` : ""}`);
  };

  const toggle = async (menu: SearchResults["menus"][number]) => {
    const next = !menu.isAvailable;
    try {
      await setMenuAvailability(restaurantId, menu.id, next);
      setResults((r) => ({ ...r, menus: r.menus.map((m) => (m.id === menu.id ? { ...m, isAvailable: next } : m)) }));
      showSuccessToast(next ? "Back on the menu" : "Marked sold out", `${menu.title} ${next ? "can be ordered again" : "is hidden from ordering"}.`);
    } catch {
      showErrorToast("Couldn't update", `${menu.title} wasn't changed. Please try again.`);
    }
  };

  const hasQuery = !!normalizeQuery(query);
  const lower = query.trim().toLowerCase();
  const visiblePages = PAGES.filter((p) => allowedPage(p.href));
  const pages = hasQuery ? visiblePages.filter((p) => p.label.toLowerCase().includes(lower)) : visiblePages;
  const nothing =
    hasQuery && !searching && !pages.length && !Object.values(results).some((list) => list.length);

  return (
    <>
      {/* Desktop: looks like a search box, opens the palette */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="relative hidden h-10 w-full max-w-sm items-center rounded-full bg-muted pl-10 pr-14 text-left text-sm text-muted-foreground transition-colors hover:bg-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:flex"
      >
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2" aria-hidden />
        Search orders, dishes, bookings…
        <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-md border border-border bg-card px-1.5 py-0.5 text-[10px] font-semibold lg:block">
          ⌘K
        </kbd>
      </button>
      {/* Mobile: icon button */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Search"
        className="flex h-10 w-10 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground md:hidden"
      >
        <Search className="h-5 w-5" aria-hidden />
      </button>

      <Dialog
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (!o) setQuery("");
        }}
      >
        <DialogContent className="top-[12%] max-w-xl translate-y-0 overflow-hidden bg-card p-0 sm:rounded-2xl">
          <DialogTitle className="sr-only">Search</DialogTitle>
          <Command
            shouldFilter={false}
            loop
            className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:text-muted-foreground [&_[cmdk-input]]:h-14 [&_[cmdk-input]]:text-base [&_[cmdk-item]]:rounded-lg [&_[cmdk-item]]:px-2 [&_[cmdk-item]]:py-2.5"
          >
            <CommandInput
              value={query}
              onValueChange={setQuery}
              placeholder="Order #, name, phone, dish, page…"
              aria-label="Search"
            />
            <CommandList className="max-h-[min(60vh,440px)] px-2 pb-2">
              {nothing && <CommandEmpty>No matches for “{query.trim()}”.</CommandEmpty>}
              {searching && !Object.values(results).some((l) => l.length) && (
                <p className="py-6 text-center text-sm text-muted-foreground" role="status">
                  Searching…
                </p>
              )}

              {!hasQuery && pending.length > 0 && (
                <CommandGroup heading="Pending orders">
                  {pending.map((o) => (
                    <CommandItem key={o.id} value={`pending-${o.id}`} onSelect={() => go("orders", o.orderNumber)}>
                      <Row icon={Receipt} title={o.customerName} meta={`#${shortNumber(o.orderNumber)} · ${money(o.total)}`} />
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}

              {results.orders.length > 0 && (
                <CommandGroup heading="Orders">
                  {results.orders.map((o) => (
                    <CommandItem key={o.id} value={`order-${o.id}`} onSelect={() => go("orders", o.orderNumber)}>
                      <Row
                        icon={Receipt}
                        title={o.customerName}
                        meta={`#${shortNumber(o.orderNumber)} · ${money(o.total)} · ${titleCase(o.status)} · ${shortDate(o.createdAt)}`}
                      />
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}

              {results.bookings.length > 0 && (
                <CommandGroup heading="Bookings">
                  {results.bookings.map((b) => (
                    <CommandItem key={b.id} value={`booking-${b.id}`} onSelect={() => go("bookings", b.bookingNumber)}>
                      <Row
                        icon={CalendarDays}
                        title={b.customerName}
                        meta={`${shortDate(b.bookingDate)} at ${b.startTime} · ${b.numberOfGuests} guests · ${titleCase(b.status)}`}
                      />
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}

              {results.menus.length > 0 && allowedPage("menues") && (
                <CommandGroup heading="Dishes">
                  {results.menus.map((m) => (
                    <CommandItem key={m.id} value={`menu-${m.id}`} onSelect={() => go("menues", m.title)}>
                      <Row
                        icon={UtensilsCrossed}
                        title={m.title}
                        meta={money(m.price)}
                        trailing={
                          !m.isAvailable && (
                            <span className="ml-2 rounded-full bg-destructive/10 px-2 py-0.5 text-xs font-medium text-destructive">
                              Sold out
                            </span>
                          )
                        }
                      />
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}

              {/* The "86 it" shortcut: one keypress hides a dish from online ordering. */}
              {results.menus.length > 0 && access.has("menu.availability") && (
                <CommandGroup heading="Availability">
                  {results.menus.map((m) => (
                    <CommandItem key={m.id} value={`avail-${m.id}`} onSelect={() => toggle(m)}>
                      <Row
                        icon={m.isAvailable ? CircleSlash : CheckCircle2}
                        title={m.isAvailable ? `Mark ${m.title} sold out` : `Make ${m.title} available again`}
                      />
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}

              {results.categories.length > 0 && (
                <CommandGroup heading="Categories">
                  {results.categories.map((c) => (
                    <CommandItem key={c.id} value={`category-${c.id}`} onSelect={() => go("categories", c.title)}>
                      <Row icon={Tags} title={c.title} />
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}

              {!hasQuery && (
                <CommandGroup heading="Quick actions">
                  {ACTIONS.filter((a) => allowedPage(a.href)).map((a) => (
                    <CommandItem key={a.label} value={`action-${a.label}`} onSelect={() => go(a.href)}>
                      <Row icon={a.icon} title={a.label} />
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}

              {pages.length > 0 && (
                <CommandGroup heading="Go to">
                  {pages.map((p) => (
                    <CommandItem key={p.label} value={`page-${p.label}`} onSelect={() => go(p.href)}>
                      <Row icon={p.icon} title={p.label} />
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
            </CommandList>
          </Command>
        </DialogContent>
      </Dialog>
    </>
  );
}
