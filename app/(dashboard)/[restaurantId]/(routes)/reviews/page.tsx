"use client";

import React, { useEffect, useMemo, useState } from "react";
import { ArrowUpDown, BadgeCheck, MessageSquare, Quote, Search, Star, X } from "lucide-react";
import useBusiness from "@restura/hooks/useBusiness";
import { Input } from "@restura/components/ui/input";
import { Skeleton } from "@restura/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@restura/components/ui/select";
import { timeAgo } from "@restura/components/dashboard/notifications/NotificationItem";
import { cn } from "@restura/lib/utils";
import { mood, pickReviews, verdict, type Mood, type ReviewSort } from "@restura/lib/reviews/summary";

interface Review {
  id: string;
  customerName: string;
  rating: number;
  comment: string;
  createdAt: string;
  orderId: string | null;
}

interface ReviewStats {
  total: number;
  averageRating: number;
  distribution: number[]; // [1★ … 5★]
}

const MOODS: { id: Mood | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "loved", label: "Loved it" },
  { id: "okay", label: "Okay" },
  { id: "unhappy", label: "Unhappy" },
];

const SORTS: Record<ReviewSort, string> = {
  newest: "Newest first",
  lowest: "Lowest rating first",
  highest: "Highest rating first",
};

function Stars({ rating, className }: { rating: number; className?: string }) {
  return (
    <span className={cn("flex gap-0.5", className)} role="img" aria-label={`${Math.round(rating * 10) / 10} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => {
        // Fill each star by how much of it the rating covers, so 4.5 shows 4½ stars.
        const fill = Math.min(1, Math.max(0, rating - (i - 1)));
        return (
          <span key={i} className="relative h-4 w-4" aria-hidden>
            <Star className="absolute inset-0 h-4 w-4 text-muted-foreground/30" />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
              <Star className="h-4 w-4 fill-warning text-warning" />
            </span>
          </span>
        );
      })}
    </span>
  );
}

const ReviewsPage = () => {
  const { businessId } = useBusiness();
  const [reviews, setReviews] = useState<Review[] | null>(null);
  const [stats, setStats] = useState<ReviewStats>({ total: 0, averageRating: 0, distribution: [0, 0, 0, 0, 0] });
  const [error, setError] = useState(false);
  const [moodFilter, setMoodFilter] = useState<Mood | "all">("all");
  const [stars, setStars] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<ReviewSort>("newest");

  useEffect(() => {
    if (!businessId) return;
    let cancelled = false;
    fetch(`/api/reviews?businessId=${businessId}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(res)))
      .then((data) => {
        if (cancelled) return;
        setReviews(data.reviews ?? []);
        if (data.stats) setStats(data.stats);
      })
      .catch(() => !cancelled && setError(true));
    return () => {
      cancelled = true;
    };
  }, [businessId]);

  const shown = useMemo(
    () =>
      pickReviews(reviews ?? [], {
        mood: moodFilter === "all" ? undefined : moodFilter,
        stars: stars ?? undefined,
        query,
        sort,
      }),
    [reviews, moodFilter, stars, query, sort]
  );

  const moodCounts = useMemo(() => {
    const c: Record<string, number> = { all: reviews?.length ?? 0, loved: 0, okay: 0, unhappy: 0 };
    for (const r of reviews ?? []) c[mood(r.rating)] += 1;
    return c;
  }, [reviews]);

  const clearFilters = () => {
    setMoodFilter("all");
    setStars(null);
    setQuery("");
  };
  const maxBar = Math.max(1, ...stats.distribution);

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
          <Star className="h-4 w-4" aria-hidden />
          Reviews
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">What guests are saying</h1>
        <p className="text-muted-foreground">Every review left on your public page.</p>
      </div>

      {error && (
        <p role="alert" className="rounded-2xl bg-destructive/10 p-4 text-sm text-destructive">
          Couldn&apos;t load your reviews. Refresh the page to try again.
        </p>
      )}

      {!reviews && !error ? (
        <ReviewsSkeleton />
      ) : reviews && reviews.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border px-6 py-16 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
            <MessageSquare className="h-5 w-5 text-muted-foreground" aria-hidden />
          </span>
          <p className="font-semibold">No reviews yet</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            When guests rate you on your public page, their words show up here.
          </p>
        </div>
      ) : reviews ? (
        <>
          {/* Score panel: the big number, how it feels, and a star breakdown you can tap to filter */}
          <section
            aria-label="Rating summary"
            className="grid gap-6 rounded-2xl border border-border bg-card p-6 shadow-soft md:grid-cols-[minmax(0,15rem)_1fr] md:gap-10"
          >
            <div className="flex flex-col items-start justify-center gap-2">
              <p className="text-6xl font-extrabold leading-none tracking-tight tabular-nums">
                {stats.averageRating.toFixed(1)}
              </p>
              <Stars rating={stats.averageRating} />
              <p className="text-sm text-muted-foreground">
                from {stats.total} {stats.total === 1 ? "review" : "reviews"}
              </p>
              <span className="mt-1 rounded-full bg-primary/10 px-3 py-1 text-sm font-semibold text-primary">
                {verdict(stats.averageRating, stats.total)}
              </span>
            </div>
            <ul className="flex flex-col justify-center gap-1" aria-label="Filter by stars">
              {[5, 4, 3, 2, 1].map((n) => {
                const count = stats.distribution[n - 1] ?? 0;
                const active = stars === n;
                return (
                  <li key={n}>
                    <button
                      type="button"
                      aria-pressed={active}
                      onClick={() => setStars(active ? null : n)}
                      className={cn(
                        "flex h-10 w-full items-center gap-3 rounded-full px-3 text-sm transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        active && "bg-primary/10 hover:bg-primary/15"
                      )}
                    >
                      <span className="flex w-8 items-center gap-1 font-semibold tabular-nums">
                        {n}
                        <Star className="h-3.5 w-3.5 fill-warning text-warning" aria-hidden />
                      </span>
                      <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted">
                        <span
                          className={cn("block h-full rounded-full", active ? "bg-primary" : "bg-warning")}
                          style={{ width: `${(count / maxBar) * 100}%` }}
                        />
                      </span>
                      <span className="w-8 text-right tabular-nums text-muted-foreground">{count}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Toolbar */}
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div role="tablist" aria-label="Filter by mood" className="flex flex-wrap gap-2">
              {MOODS.map((m) => (
                <button
                  key={m.id}
                  role="tab"
                  aria-selected={moodFilter === m.id}
                  onClick={() => setMoodFilter(m.id)}
                  className={cn(
                    "inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    moodFilter === m.id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-muted"
                  )}
                >
                  {m.label}
                  <span className="tabular-nums opacity-70">{moodCounts[m.id]}</span>
                </button>
              ))}
              {stars && (
                <button
                  type="button"
                  onClick={() => setStars(null)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full bg-primary/10 px-4 text-sm font-semibold text-primary hover:bg-primary/15"
                >
                  Only {stars}★
                  <X className="h-4 w-4" aria-label="Remove star filter" />
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2 sm:flex-nowrap">
              <div className="relative basis-full sm:flex-1 lg:w-72 lg:flex-none">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                <Input
                  type="search"
                  aria-label="Search reviews"
                  placeholder="Search words or names"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="h-10 rounded-full pl-9"
                />
              </div>
              <Select value={sort} onValueChange={(v) => setSort(v as ReviewSort)}>
                <SelectTrigger aria-label="Sort reviews" className="h-10 w-auto shrink-0 gap-2 rounded-full bg-card px-4 text-sm font-medium">
                  <ArrowUpDown className="h-4 w-4 text-muted-foreground" aria-hidden />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent align="end">
                  {Object.entries(SORTS).map(([id, label]) => (
                    <SelectItem key={id} value={id}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {stats.total > reviews.length && (
            <p className="text-sm text-muted-foreground">Showing your latest {reviews.length} reviews.</p>
          )}

          {shown.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border px-6 py-12 text-center">
              <p className="font-semibold">Nothing matches</p>
              <button
                type="button"
                onClick={clearFilters}
                className="h-10 rounded-full border border-border bg-card px-4 text-sm font-semibold hover:bg-muted"
              >
                Clear filters
              </button>
            </div>
          ) : (
            /* Guestbook wall: cards flow into columns like notes pinned on a board */
            <ul className="columns-1 gap-4 md:columns-2 xl:columns-3">
              {shown.map((r) => {
                const unhappy = mood(r.rating) === "unhappy";
                const short = r.comment.length < 90;
                return (
                  <li
                    key={r.id}
                    className={cn(
                      "relative mb-4 break-inside-avoid rounded-2xl border bg-card p-5 shadow-soft transition-shadow hover:shadow-elevated",
                      unhappy ? "border-destructive/30" : "border-border"
                    )}
                  >
                    <Quote className="absolute right-4 top-4 h-10 w-10 text-primary/10" aria-hidden />
                    <div className="flex flex-wrap items-center gap-2">
                      <Stars rating={r.rating} />
                      {unhappy && (
                        <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-xs font-semibold text-destructive">
                          Needs attention
                        </span>
                      )}
                    </div>
                    <blockquote
                      className={cn(
                        "mt-3 whitespace-pre-line text-foreground",
                        short ? "text-lg font-medium leading-snug" : "text-[15px] leading-relaxed"
                      )}
                    >
                      {r.comment}
                    </blockquote>
                    <div className="mt-4 flex items-center gap-3 border-t border-dashed border-border pt-4">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
                        {(r.customerName || "?").charAt(0).toUpperCase()}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">{r.customerName}</p>
                        <p className="text-xs text-muted-foreground">
                          <time dateTime={r.createdAt}>{timeAgo(r.createdAt)}</time>
                        </p>
                      </div>
                      {r.orderId && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-xs font-semibold text-success">
                          <BadgeCheck className="h-3.5 w-3.5" aria-hidden />
                          Verified order
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      ) : null}
    </div>
  );
};

/** Same shapes as the loaded page, so nothing jumps when reviews arrive. */
function ReviewsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading reviews" className="space-y-6">
      <div className="grid gap-6 rounded-2xl border border-border bg-card p-6 md:grid-cols-[minmax(0,15rem)_1fr] md:gap-10">
        <div className="space-y-3">
          <Skeleton className="h-14 w-28 rounded-2xl" />
          <Skeleton className="h-4 w-24 rounded-full" />
          <Skeleton className="h-7 w-36 rounded-full" />
        </div>
        <div className="space-y-3">
          {["a", "b", "c", "d", "e"].map((k) => (
            <Skeleton key={k} className="h-6 w-full rounded-full" />
          ))}
        </div>
      </div>
      <div className="flex gap-2">
        {["a", "b", "c", "d"].map((k) => (
          <Skeleton key={k} className="h-10 w-24 rounded-full" />
        ))}
      </div>
      <div className="columns-1 gap-4 md:columns-2 xl:columns-3">
        {[
          { k: "a", h: "h-40" },
          { k: "b", h: "h-56" },
          { k: "c", h: "h-44" },
          { k: "d", h: "h-52" },
          { k: "e", h: "h-40" },
          { k: "f", h: "h-48" },
        ].map(({ k, h }) => (
          <Skeleton key={k} className={cn("mb-4 w-full break-inside-avoid rounded-2xl", h)} />
        ))}
      </div>
    </div>
  );
}

export default ReviewsPage;
