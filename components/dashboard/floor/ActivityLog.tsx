"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Armchair, ArrowUpRight, Banknote, ChevronDown, Receipt, ScrollText, Search, TriangleAlert, UserRound, Users, X } from "lucide-react";
import { Button } from "@restura/components/ui/button";
import { Input } from "@restura/components/ui/input";
import { Skeleton } from "@restura/components/ui/skeleton";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@restura/components/ui/sheet";
import Busy from "@restura/components/custom/Busy";
import { cn } from "@restura/lib/utils";
import { floorActivity } from "@restura/actions/floor/action";
import type { ActivityCounts, ActivityRow } from "@restura/services/activity.service";

type Filter = "order" | "table" | "payment" | "issues" | null;
type Props = { businessId: string; refresh: number; tableId?: string | null; tableName?: string | null };

const LATEST = 5;
const PAGE = 30;
const tz = () => new Date().getTimezoneOffset();
const money = (n: number) => `$${n.toFixed(2)}`;

const TILES: { id: Filter; label: string; Icon: typeof Receipt; count: (c: ActivityCounts) => number }[] = [
  { id: "order", label: "Orders", Icon: Receipt, count: (c) => c.order },
  { id: "table", label: "Tables", Icon: Users, count: (c) => c.table },
  { id: "payment", label: "Payments", Icon: Banknote, count: (c) => c.payment },
  { id: "issues", label: "Issues", Icon: TriangleAlert, count: (c) => c.issues },
];

// Problems (cancelled, left without paying, refunds) stand out in red; otherwise colour follows the kind.
function look(r: ActivityRow) {
  if (r.problem) return { Icon: TriangleAlert, tone: "bg-destructive/15 text-destructive" };
  if (r.kind === "payment") return { Icon: Banknote, tone: "bg-highlight/15 text-highlight" };
  if (r.kind === "table") return { Icon: Users, tone: "bg-sky-500/15 text-sky-600 dark:text-sky-400" };
  return { Icon: Receipt, tone: "bg-primary/15 text-primary" };
}

/** "10:28 AM" → ["10:28", "AM"]; 24-hour locales have no second part. */
function clockParts(iso: string) {
  const [t, ...rest] = new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }).split(" ");
  return [t, rest.join(" ")] as const;
}

/** Re-renders every 30 s so "New" tags drop off on their own. */
function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

/**
 * Today's activity on the floor plan: totals, then the 5 newest events, with See all opening the
 * whole day in a side panel. With tableId it shows only that table (folded until opened, so it
 * never slows the bill). It reloads when `refresh` changes: the floor plan bumps it on each change.
 */
export default function ActivityLog(props: Props) {
  const [open, setOpen] = useState(false);
  if (!props.tableId) return <Latest {...props} />;
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex h-11 w-full items-center justify-between rounded-full border border-border px-4 text-sm font-semibold transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="flex items-center gap-2">
          <ScrollText className="h-4 w-4" aria-hidden />
          Activity today
        </span>
        <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <div className="mt-4">
          <Latest {...props} />
        </div>
      )}
    </div>
  );
}

function Latest({ businessId, refresh, tableId = null, tableName = null }: Props) {
  const [rows, setRows] = useState<ActivityRow[] | null>(null);
  const [counts, setCounts] = useState<ActivityCounts | null>(null);
  const [failed, setFailed] = useState(false);
  const [all, setAll] = useState<{ filter: Filter } | null>(null);
  const now = useNow();
  const inPanel = !!tableId;

  const load = useCallback(async () => {
    try {
      // One extra row says whether there's more than the 5 shown.
      const r = await floorActivity(businessId, { tzOffsetMin: tz(), tableId, take: LATEST + 1, withCounts: true });
      setRows(r.rows);
      setCounts(r.counts);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [businessId, tableId]);
  useEffect(() => {
    load();
  }, [load, refresh]);

  const shown = rows?.slice(0, LATEST) ?? [];
  const more = (rows?.length ?? 0) > LATEST;
  const id = `activity-${tableId ?? "all"}`;

  return (
    <section aria-labelledby={id} className={cn(!inPanel && "overflow-hidden rounded-2xl border border-border bg-card")}>
      {!inPanel && (
        <div className="border-b border-border/60 p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id={id} className="flex items-center gap-2 text-lg font-semibold tracking-tight">
                Live activity
                <span className="relative flex h-2 w-2" aria-hidden>
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60 motion-reduce:animate-none" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
                </span>
              </h2>
              <p className="text-sm text-muted-foreground">{counts ? `Today · ${counts.all} ${counts.all === 1 ? "event" : "events"}` : "Today"}</p>
            </div>
            <Button variant="outline" size="sm" className="h-9 rounded-full" onClick={() => setAll({ filter: null })}>
              See all
              <ArrowUpRight className="ml-1 h-4 w-4" aria-hidden />
            </Button>
          </div>
          {/* Today's totals; each opens the full list on that kind. */}
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {TILES.map(({ id: f, label, Icon, count }) => {
              const n = counts ? count(counts) : null;
              const alert = f === "issues" && !!n;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => setAll({ filter: f })}
                  className={cn(
                    "flex items-center gap-3 rounded-2xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    alert ? "border-destructive/30 bg-destructive/5 hover:bg-destructive/10" : "border-border hover:bg-muted/60",
                  )}
                >
                  <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl", alert ? "bg-destructive/15 text-destructive" : "bg-muted text-muted-foreground")}>
                    <Icon className="h-4 w-4" aria-hidden />
                  </span>
                  <span className="min-w-0">
                    <span className={cn("block text-xl font-bold leading-none tabular-nums", alert && "text-destructive")}>{n ?? "–"}</span>
                    <span className="mt-1 block text-xs text-muted-foreground">{label}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
      {inPanel && (
        <h2 id={id} className="sr-only">
          Activity at {tableName ?? "this table"}
        </h2>
      )}

      <div className={cn(!inPanel && "p-5")}>
        {rows === null && !failed ? (
          <FeedSkeleton n={3} />
        ) : failed && !rows ? (
          <p className="text-sm text-muted-foreground">
            Couldn&apos;t load the activity.{" "}
            <button type="button" onClick={load} className="font-medium text-foreground underline underline-offset-2">
              Try again
            </button>
          </p>
        ) : shown.length === 0 ? (
          <Empty title="Nothing yet today" text={inPanel ? "Seating, orders and payments at this table show up here." : "New orders, seated tables and payments show up here the moment they happen."} />
        ) : (
          <>
            <Feed rows={shown} now={now} />
            {more && (
              <Button variant="ghost" className="mt-2 h-10 w-full rounded-full text-muted-foreground" onClick={() => setAll({ filter: null })}>
                {inPanel ? `See all activity at ${tableName ?? "this table"}` : `See all ${counts?.all ?? ""} events`}
              </Button>
            )}
          </>
        )}
      </div>

      <AllActivity
        open={!!all}
        initialFilter={all?.filter ?? null}
        onOpenChange={(o) => !o && setAll(null)}
        businessId={businessId}
        tableId={tableId}
        tableName={tableName}
        refresh={refresh}
      />
    </section>
  );
}

/** Time column, a line joining the events, then what happened. */
function Feed({ rows, now, ring = "ring-card" }: { rows: ActivityRow[]; now: number; ring?: string }) {
  return (
    <ol aria-live="polite">
      {rows.map((r, i) => {
        const { Icon, tone } = look(r);
        const [time, ampm] = clockParts(r.at);
        const fresh = now - new Date(r.at).getTime() < 2 * 60_000;
        return (
          <li key={r.id} className="grid grid-cols-[3rem_2rem_minmax(0,1fr)] gap-x-3">
            <time dateTime={r.at} className="pt-1.5 text-right leading-tight">
              <span className="block text-sm font-semibold tabular-nums">{time}</span>
              {ampm && <span className="block text-[11px] uppercase tracking-wide text-muted-foreground">{ampm}</span>}
            </time>
            <div className="relative flex justify-center">
              <span aria-hidden className={cn("absolute w-px bg-border", i === 0 ? "top-4" : "top-0", i === rows.length - 1 ? "h-4" : "bottom-0")} />
              <span className={cn("relative mt-0.5 flex h-8 w-8 items-center justify-center rounded-full ring-4", ring, tone)}>
                <Icon className="h-4 w-4" aria-hidden />
              </span>
            </div>
            <div className={cn("min-w-0", i < rows.length - 1 && "pb-5")}>
              <div className="flex items-start justify-between gap-3 pt-1">
                <p className="min-w-0 text-sm leading-snug">
                  <span className={cn("font-semibold", r.problem && "text-destructive")}>{r.title}</span>
                  {r.ref && <span className="ml-1.5 font-mono text-xs text-muted-foreground">{r.ref}</span>}
                  {fresh && <span className="ml-2 inline-flex h-5 items-center rounded-full bg-primary px-1.5 align-[1px] text-[10px] font-bold uppercase tracking-wide text-primary-foreground">New</span>}
                </p>
                {r.amount != null && <span className="shrink-0 text-sm font-bold tabular-nums">{money(r.amount)}</span>}
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                {r.place && (
                  <span className="inline-flex h-6 shrink-0 items-center gap-1 rounded-full bg-foreground/[0.07] px-2 text-xs font-semibold">
                    <Armchair className="h-3 w-3 opacity-70" aria-hidden />
                    {r.place}
                  </span>
                )}
                {r.who && (
                  <span className="inline-flex h-6 shrink-0 items-center gap-1 rounded-full bg-primary/10 px-2 text-xs font-semibold text-foreground">
                    <UserRound className="h-3 w-3 opacity-70" aria-hidden />
                    <span className="sr-only">By </span>
                    {r.who}
                  </span>
                )}
                {r.note && <span className="text-xs text-muted-foreground">{r.note}</span>}
                {r.items.map((it) => (
                  <span key={it} className="inline-flex h-6 max-w-[12rem] items-center truncate whitespace-nowrap rounded-full border border-border bg-background/40 px-2 text-xs">
                    {it}
                  </span>
                ))}
                {r.moreItems > 0 && <span className="text-xs text-muted-foreground">+{r.moreItems} more</span>}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function FeedSkeleton({ n }: { n: number }) {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading activity">
      {Array.from({ length: n }, (_, k) => (
        <div key={`s${k}`} className="grid grid-cols-[3rem_2rem_minmax(0,1fr)] gap-x-3">
          <Skeleton className="ml-auto h-4 w-10 rounded-full" />
          <Skeleton className="h-8 w-8 rounded-full" />
          <div className="space-y-2">
            <Skeleton className="h-4 w-1/2 rounded-full" />
            <Skeleton className="h-5 w-1/3 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

function Empty({ title, text }: { title: string; text: string }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-border px-6 py-10 text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <ScrollText className="h-5 w-5" aria-hidden />
      </span>
      <p className="mt-3 text-sm font-semibold">{title}</p>
      <p className="mt-1 max-w-xs text-sm text-muted-foreground">{text}</p>
    </div>
  );
}

/** The whole day in a side panel: totals that filter, search, and the events under hour headings. */
function AllActivity({
  open,
  initialFilter,
  onOpenChange,
  businessId,
  tableId,
  tableName,
  refresh,
}: {
  open: boolean;
  initialFilter: Filter;
  onOpenChange: (o: boolean) => void;
  businessId: string;
  tableId: string | null;
  tableName: string | null;
  refresh: number;
}) {
  const [filter, setFilter] = useState<Filter>(initialFilter);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [rows, setRows] = useState<ActivityRow[] | null>(null);
  const [counts, setCounts] = useState<ActivityCounts | null>(null);
  const [more, setMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [failed, setFailed] = useState(false);
  const paged = useRef(false);
  const now = useNow();

  useEffect(() => {
    if (open) {
      setFilter(initialFilter);
      setQuery("");
      setSearch("");
    }
  }, [open, initialFilter]);
  // Search as you type, once typing pauses.
  useEffect(() => {
    const id = setTimeout(() => setSearch(query.trim()), 300);
    return () => clearTimeout(id);
  }, [query]);

  const load = useCallback(
    async (quiet = false) => {
      if (!quiet) setRows(null);
      try {
        const r = await floorActivity(businessId, { tzOffsetMin: tz(), kind: filter, search, tableId, take: PAGE, withCounts: true });
        setRows(r.rows);
        setCounts(r.counts);
        setMore(r.rows.length === PAGE);
        paged.current = false;
        setFailed(false);
      } catch {
        setFailed(true);
      }
    },
    [businessId, filter, search, tableId],
  );
  useEffect(() => {
    if (open) load();
  }, [open, load]);
  // New events while it's open, unless older pages are loaded (they'd be dropped).
  useEffect(() => {
    if (open && refresh && !paged.current) load(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only on a new floor change
  }, [refresh]);

  const showMore = async () => {
    if (!rows?.length) return;
    setLoadingMore(true);
    try {
      const r = await floorActivity(businessId, { tzOffsetMin: tz(), kind: filter, search, tableId, take: PAGE, before: rows[rows.length - 1].at });
      paged.current = true;
      setRows((cur) => [...(cur ?? []), ...r.rows.filter((x) => !cur?.some((c) => c.id === x.id))]);
      setMore(r.rows.length === PAGE);
    } catch {
      setFailed(true);
    } finally {
      setLoadingMore(false);
    }
  };

  // Under hour headings ("10 AM · 6 events"), newest first.
  const groups: { hour: string; rows: ActivityRow[] }[] = [];
  for (const r of rows ?? []) {
    const hour = new Date(r.at).toLocaleTimeString([], { hour: "numeric" });
    if (groups[groups.length - 1]?.hour === hour) groups[groups.length - 1].rows.push(r);
    else groups.push({ hour, rows: [r] });
  }
  const segments: { id: Filter; label: string; n: number | null }[] = [
    { id: null, label: "All", n: counts?.all ?? null },
    ...TILES.map((t) => ({ id: t.id, label: t.label, n: counts ? t.count(counts) : null })),
  ];
  const today = new Date().toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" });

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-xl">
        <SheetHeader className="space-y-4 border-b border-border px-6 pb-5 pt-6 text-left">
          <div>
            <SheetTitle className="text-xl">{tableId ? `Activity at ${tableName ?? "this table"}` : "Today's activity"}</SheetTitle>
            <SheetDescription>{today} · updates by itself</SheetDescription>
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search a table, dish, guest, staff or order number"
              aria-label="Search activity"
              className="h-11 rounded-full pl-10 pr-10"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            )}
          </div>
          <div role="group" aria-label="Show" className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5">
            {segments.map((s) => {
              const active = filter === s.id;
              const alert = s.id === "issues" && !!s.n;
              return (
                <button
                  key={s.label}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilter(s.id)}
                  className={cn(
                    "inline-flex h-9 shrink-0 items-center gap-2 rounded-full border px-3.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active ? "border-foreground bg-foreground text-background" : "border-border hover:bg-muted",
                  )}
                >
                  {s.label}
                  {s.n != null && (
                    <span
                      className={cn(
                        "min-w-[1.25rem] rounded-full px-1.5 text-xs tabular-nums",
                        active ? "bg-background/20" : alert ? "bg-destructive/15 text-destructive" : "bg-muted text-muted-foreground",
                      )}
                    >
                      {s.n}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </SheetHeader>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6">
          {rows === null && !failed ? (
            <div className="pt-6">
              <FeedSkeleton n={6} />
            </div>
          ) : failed && !rows ? (
            <p className="pt-6 text-sm text-muted-foreground">
              Couldn&apos;t load the activity.{" "}
              <button type="button" onClick={() => load()} className="font-medium text-foreground underline underline-offset-2">
                Try again
              </button>
            </p>
          ) : rows!.length === 0 ? (
            <div className="pt-6">
              <Empty title={search ? `Nothing matches “${search}”` : "Nothing here today"} text={search ? "Try a table name like T3, a dish, or part of an order number." : "Pick another filter to see more."} />
            </div>
          ) : (
            <>
              {groups.map((g) => (
                <section key={g.rows[0].id} aria-label={g.hour}>
                  <h3 className="sticky top-0 z-10 -mx-6 flex items-center gap-3 bg-background/95 px-6 py-3 backdrop-blur">
                    <span className="text-xs font-bold uppercase tracking-wider">{g.hour}</span>
                    <span className="h-px flex-1 bg-border" aria-hidden />
                    <span className="text-xs tabular-nums text-muted-foreground">
                      {g.rows.length} {g.rows.length === 1 ? "event" : "events"}
                    </span>
                  </h3>
                  <div className="pb-2 pt-1">
                    <Feed rows={g.rows} now={now} ring="ring-background" />
                  </div>
                </section>
              ))}
              {more && (
                <Button variant="outline" className="mt-4 h-11 w-full rounded-full" disabled={loadingMore} onClick={showMore}>
                  {loadingMore ? <Busy>Loading…</Busy> : "Show earlier"}
                </Button>
              )}
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
