"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AlertTriangle, ArrowUpDown, CalendarDays, Mail, Phone, Receipt, Search, Users } from "lucide-react";
import { getCustomers } from "@restura/actions/customers/action";
import { useLiveFeed } from "@restura/components/dashboard/live/LiveFeedProvider";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@restura/components/ui/sheet";
import { Input } from "@restura/components/ui/input";
import { Skeleton } from "@restura/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@restura/components/ui/select";
import { cn } from "@restura/lib/utils";
import { maskPhone, type Customer, type Segment } from "@restura/lib/customers/group";
import { orderCode } from "@restura/lib/orders/kitchen";

const money = (n: number) => `$${n.toFixed(2)}`;

const SEGMENT: Record<Segment, { label: string; className: string }> = {
  regular: { label: "Regular", className: "bg-primary/10 text-primary" },
  new: { label: "New", className: "bg-chart-3/15 text-foreground" },
  lapsed: { label: "Haven't been back", className: "bg-warning/15 text-foreground" },
  occasional: { label: "Occasional", className: "bg-muted text-muted-foreground" },
};

const FILTERS: { id: "all" | Segment; label: string }[] = [
  { id: "all", label: "All" },
  { id: "regular", label: "Regulars" },
  { id: "new", label: "New" },
  { id: "lapsed", label: "Haven't been back" },
];

const SORTS = {
  spent: { label: "Best customers", fn: (a: Customer, b: Customer) => b.spent - a.spent || b.visits - a.visits },
  visits: { label: "Most visits", fn: (a: Customer, b: Customer) => b.visits - a.visits || b.spent - a.spent },
  recent: { label: "Recently seen", fn: (a: Customer, b: Customer) => (b.lastSeen ?? "").localeCompare(a.lastSeen ?? "") },
  name: { label: "Name", fn: (a: Customer, b: Customer) => a.name.localeCompare(b.name) },
};

const ORDER_STATUS: Record<string, string> = {
  PENDING: "New",
  CONFIRMED: "Accepted",
  PREPARING: "Cooking",
  READY: "Ready",
  DELIVERED: "Done",
  CANCELLED: "Cancelled",
};
const BOOKING_STATUS: Record<string, string> = {
  PENDING: "Requested",
  CONFIRMED: "Confirmed",
  SEATED: "Seated",
  COMPLETED: "Completed",
  NO_SHOW: "No-show",
  CANCELLED: "Cancelled",
};
const TYPE_WORD: Record<string, string> = { DINE_IN: "Dine-in", TAKEAWAY: "Takeaway", DELIVERY: "Delivery" };

function ago(iso: string | null) {
  if (!iso) return "Not yet";
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 30) return `${days} days ago`;
  if (days < 60) return "A month ago";
  if (days < 365) return `${Math.floor(days / 30)} months ago`;
  return "Over a year ago";
}

const shortDate = (iso: string, year = true) =>
  new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", ...(year && { year: "numeric" }) });

export default function CustomersView({ businessId }: { businessId: string }) {
  const { ordersVersion, bookingsVersion } = useLiveFeed();
  const [customers, setCustomers] = useState<Customer[] | null>(null);
  const [error, setError] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | Segment>("all");
  const [sort, setSort] = useState<keyof typeof SORTS>("spent");
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getCustomers(businessId)
      .then((c) => !cancelled && (setCustomers(c), setError(false)))
      .catch(() => !cancelled && setError(true));
    return () => {
      cancelled = true;
    };
  }, [businessId, ordersVersion, bookingsVersion]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: customers?.length ?? 0 };
    for (const x of customers ?? []) c[x.segment] = (c[x.segment] ?? 0) + 1;
    return c;
  }, [customers]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const digits = q.replace(/\D/g, "");
    return (customers ?? [])
      .filter((c) => filter === "all" || c.segment === filter)
      .filter(
        (c) =>
          !q ||
          c.name.toLowerCase().includes(q) ||
          c.email.includes(q) ||
          (digits.length >= 3 && c.phone.replace(/\D/g, "").includes(digits))
      )
      .sort(SORTS[sort].fn);
  }, [customers, query, filter, sort]);

  const open = customers?.find((c) => c.id === openId) ?? null;

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
          <Users className="h-4 w-4" aria-hidden />
          Customers
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">Your guests</h1>
        <p className="text-muted-foreground">
          Everyone who has ordered online or booked a table, matched by email or phone.
        </p>
      </div>

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div role="tablist" aria-label="Filter customers" className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              role="tab"
              aria-selected={filter === f.id}
              onClick={() => setFilter(f.id)}
              className={cn(
                "inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                filter === f.id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-muted"
              )}
            >
              {f.label}
              <span className="tabular-nums opacity-70">{counts[f.id] ?? 0}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 sm:flex-nowrap">
          <div className="relative basis-full sm:flex-1 md:w-72 md:flex-none">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              type="search"
              aria-label="Search customers"
              placeholder="Search guests"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-10 rounded-full pl-9"
            />
          </div>
          <Select value={sort} onValueChange={(v) => setSort(v as keyof typeof SORTS)}>
            <SelectTrigger aria-label="Sort customers" className="h-10 w-auto shrink-0 gap-2 rounded-full bg-card px-4 text-sm font-medium">
              <ArrowUpDown className="h-4 w-4 text-muted-foreground" aria-hidden />
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              {Object.entries(SORTS).map(([id, s]) => (
                <SelectItem key={id} value={id}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-2xl bg-destructive/10 p-4 text-sm text-destructive">
          Couldn&apos;t load customers. Refresh the page to try again.
        </p>
      )}
      {!customers && !error && (
        // Same shape as the real rows, so nothing jumps when they arrive.
        <ul aria-busy="true" aria-label="Loading customers" className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
          {["a", "b", "c", "d", "e"].map((k) => (
            <li key={k} className="flex items-center gap-4 px-4 py-3.5">
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-4 w-36 rounded-full" />
                <Skeleton className="h-3 w-24 rounded-full" />
              </div>
              <Skeleton className="h-4 w-14 rounded-full" />
              <Skeleton className="hidden h-4 w-16 rounded-full md:block" />
              <Skeleton className="hidden h-4 w-24 rounded-full md:block" />
              <Skeleton className="h-5 w-16 rounded-full" />
            </li>
          ))}
        </ul>
      )}
      {customers && shown.length === 0 && (
        <p className="rounded-2xl border border-dashed border-border py-12 text-center text-muted-foreground">
          {customers.length === 0 ? "No customers yet. They appear here after their first order or booking." : "No one matches that."}
        </p>
      )}

      {shown.length > 0 && (
        <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
          {shown.map((c) => (
            <li key={c.id}>
              <button
                onClick={() => setOpenId(c.id)}
                className="grid w-full grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-4 py-3 text-left transition-colors hover:bg-muted/60 focus-visible:bg-muted focus-visible:outline-none md:grid-cols-[minmax(0,2fr)_6rem_6rem_8rem_auto]"
              >
                <span className="min-w-0">
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="truncate font-semibold">{c.name || "No name given"}</span>
                    {c.member && <span className="shrink-0 rounded-full bg-highlight/10 px-2 py-0.5 text-[11px] font-semibold text-highlight">Member</span>}
                  </span>
                  <span className="block truncate text-sm text-muted-foreground">{maskPhone(c.phone) || c.email}</span>
                </span>
                <span className="text-right text-sm tabular-nums md:text-left">
                  <span className="font-semibold">{c.visits}</span> {c.visits === 1 ? "visit" : "visits"}
                </span>
                <span className="hidden font-semibold tabular-nums md:block">{money(c.spent)}</span>
                <span className="text-sm text-muted-foreground">
                  {c.nextBooking ? `Booked ${shortDate(c.nextBooking, false)}` : ago(c.lastSeen)}
                </span>
                <span className="flex items-center justify-end gap-2">
                  {c.noShows > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-destructive/10 px-2 py-0.5 text-xs font-semibold text-destructive">
                      <AlertTriangle className="h-3 w-3" aria-hidden />
                      {c.noShows} no-show{c.noShows > 1 ? "s" : ""}
                    </span>
                  )}
                  <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", SEGMENT[c.segment].className)}>
                    {SEGMENT[c.segment].label}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <Sheet open={!!open} onOpenChange={(v) => !v && setOpenId(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-md">
          {open && (
            <div className="space-y-6">
              <SheetHeader className="space-y-1 text-left">
                <div className="flex flex-wrap items-center gap-2">
                  <SheetTitle className="text-2xl">{open.name || "No name given"}</SheetTitle>
                  <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", SEGMENT[open.segment].className)}>
                    {SEGMENT[open.segment].label}
                  </span>
                </div>
                <SheetDescription>First seen {shortDate(open.firstSeen)}</SheetDescription>
              </SheetHeader>

              <div className="flex flex-wrap gap-2">
                {open.phone && (
                  <a
                    href={`tel:${open.phone}`}
                    className="inline-flex h-10 items-center gap-2 rounded-full border border-border px-4 text-sm font-semibold hover:bg-muted"
                  >
                    <Phone className="h-4 w-4" aria-hidden />
                    {open.phone}
                  </a>
                )}
                {open.email && (
                  <a
                    href={`mailto:${open.email}`}
                    className="inline-flex h-10 min-w-0 items-center gap-2 rounded-full border border-border px-4 text-sm font-semibold hover:bg-muted"
                  >
                    <Mail className="h-4 w-4 shrink-0" aria-hidden />
                    <span className="truncate">{open.email}</span>
                  </a>
                )}
              </div>

              <dl className="grid grid-cols-2 gap-3">
                {[
                  ["Visits", String(open.visits)],
                  ["Spent", money(open.spent)],
                  ["Average order", open.orders ? money(open.spent / open.orders) : "-"],
                  open.nextBooking ? ["Next booking", shortDate(open.nextBooking, false)] : ["Last seen", ago(open.lastSeen)],
                ].map(([k, v]) => (
                  <div key={k} className="rounded-2xl bg-muted p-3">
                    <dt className="text-xs text-muted-foreground">{k}</dt>
                    <dd className="text-lg font-semibold tabular-nums">{v}</dd>
                  </div>
                ))}
              </dl>

              {(open.noShows > 0 || open.cancelled > 0) && (
                <p className="flex items-start gap-2 rounded-2xl bg-destructive/10 p-3 text-sm text-destructive">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                  {[
                    open.noShows && `${open.noShows} no-show${open.noShows > 1 ? "s" : ""}`,
                    open.cancelled && `${open.cancelled} cancelled`,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              )}

              {open.favourites.length > 0 && (
                <section>
                  <h3 className="mb-2 text-sm font-semibold text-muted-foreground">Usually orders</h3>
                  <ul className="flex flex-wrap gap-2">
                    {open.favourites.map((f) => (
                      <li key={f.title} className="rounded-full bg-primary/10 px-3 py-1 text-sm font-medium text-primary">
                        {f.title} <span className="tabular-nums opacity-70">×{f.quantity}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              <section>
                <h3 className="mb-2 text-sm font-semibold text-muted-foreground">History</h3>
                <ul className="divide-y divide-border rounded-2xl border border-border">
                  {open.history.map((v) => (
                    <li key={`${v.kind}-${v.id}`} className="flex items-center gap-3 px-3 py-2.5 text-sm">
                      {v.kind === "order" ? (
                        <Receipt className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                      ) : (
                        <CalendarDays className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium">
                          {v.kind === "order"
                            ? `#${orderCode(v.id) ?? v.id} · ${TYPE_WORD[v.orderType ?? ""] ?? "Order"}`
                            : `Booking · ${v.guests} ${v.guests === 1 ? "guest" : "guests"}`}
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          {shortDate(v.at)} · {(v.kind === "order" ? ORDER_STATUS : BOOKING_STATUS)[v.status] ?? v.status}
                        </span>
                      </span>
                      {v.kind === "order" && (
                        <span
                          className={cn("font-semibold tabular-nums", v.status === "CANCELLED" && "text-muted-foreground line-through")}
                        >
                          {money(v.amount ?? 0)}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
