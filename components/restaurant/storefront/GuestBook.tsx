"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, PenLine, Star } from "lucide-react";
import { cn } from "@restura/lib/utils";
import SectionHeading from "./SectionHeading";

type Review = { id: string; customerName: string; rating: number; comment: string; createdAt: Date | string };

// Fixed locale + UTC so server and browser print the same date.
const formatDate = (d: Date | string) =>
  new Date(d).toLocaleDateString("en-US", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

function Stars({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn("inline-flex gap-0.5", className)} role="img" aria-label={`${value} out of 5 stars`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star
          key={`s${i + 1}`}
          className={cn("h-3.5 w-3.5", i < Math.round(value) ? "fill-current" : "opacity-20")}
          aria-hidden
        />
      ))}
    </span>
  );
}

export default function GuestBook({
  base,
  reviews,
  stats,
}: {
  base: string;
  reviews: Review[];
  stats: { total: number; averageRating: number; distribution?: number[] };
}) {
  const [index, setIndex] = useState(0);

  const count = reviews.length;
  const current = reviews[index];
  const go = (step: number) => setIndex((i) => (i + step + count) % count);
  const dist = stats.distribution ?? [0, 0, 0, 0, 0];
  const maxBar = Math.max(1, ...dist);

  const quoteSize =
    current && current.comment.length > 220
      ? "text-2xl sm:text-3xl"
      : current && current.comment.length > 110
        ? "text-3xl sm:text-4xl"
        : "text-4xl sm:text-5xl lg:text-6xl";

  return (
    <section id="reviews" className="scroll-mt-20 border-t border-foreground/10 py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid gap-16 lg:grid-cols-12 lg:gap-14">
          {/* ---------- score ---------- */}
          <div className="lg:col-span-4">
            <SectionHeading index="06" eyebrow="Guest book" title="Kind" accent="words." />
            <Link
              href={`${base}/review`}
              className="group mt-8 inline-flex h-12 items-center gap-2.5 rounded-full border border-foreground/80 px-6 text-sm font-semibold transition-colors hover:bg-foreground hover:text-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <PenLine className="h-4 w-4" aria-hidden />
              Sign the guest book
            </Link>

            {stats.total > 0 && (
              <div className="mt-12">
                <div className="flex items-end gap-4">
                  <p className="font-display text-[6.5rem] font-semibold leading-[0.8] tracking-tight tabular-nums">
                    {stats.averageRating.toFixed(1)}
                  </p>
                  <div className="pb-1">
                    <Stars value={stats.averageRating} className="text-primary" />
                    <p className="mt-1 text-sm text-muted-foreground">
                      {stats.total} {stats.total === 1 ? "review" : "reviews"}
                    </p>
                  </div>
                </div>

                <ul className="mt-10 space-y-2.5" aria-label="Ratings breakdown">
                  {[5, 4, 3, 2, 1].map((star) => {
                    const n = dist[star - 1];
                    return (
                      <li key={star} className="grid grid-cols-[2.5rem_1fr_2rem] items-center gap-3 text-sm">
                        <span className="tabular-nums text-muted-foreground">{star} ★</span>
                        <span className="h-1.5 overflow-hidden rounded-full bg-foreground/10" aria-hidden>
                          <span
                            className="block h-full rounded-full bg-foreground"
                            style={{ width: `${(n / maxBar) * 100}%` }}
                          />
                        </span>
                        <span className="text-right tabular-nums">
                          {n}
                          <span className="sr-only"> {n === 1 ? "review" : "reviews"} with {star} stars</span>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>

          {/* ---------- quote stage ---------- */}
          <div className="relative lg:col-span-8 lg:pt-6">
            <span
              className="pointer-events-none absolute -left-1 -top-20 select-none font-display text-[10rem] leading-none text-primary/15 sm:-top-28 sm:text-[14rem] lg:-top-24"
              aria-hidden
            >
              “
            </span>

            {current ? (
              <figure className="relative flex flex-col pt-6 sm:pt-10 lg:min-h-[22rem] lg:pt-12">
                <blockquote
                  key={current.id}
                  aria-live="polite"
                  className={cn(
                    "font-display leading-[1.1] tracking-tight motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-3 motion-safe:duration-500",
                    quoteSize,
                  )}
                >
                  {current.comment}
                </blockquote>
                <figcaption className="mt-10 flex items-center gap-4">
                  <span
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 font-display text-xl text-primary"
                    aria-hidden
                  >
                    {current.customerName.trim().charAt(0).toUpperCase() || "?"}
                  </span>
                  <span>
                    <span className="block font-semibold">{current.customerName}</span>
                    <span className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Stars value={current.rating} className="text-foreground" />
                      {formatDate(current.createdAt)}
                    </span>
                  </span>
                </figcaption>

                {count > 1 && (
                  <div className="mt-auto flex items-center gap-6 pt-12">
                    <p className="font-display text-lg tabular-nums">
                      {String(index + 1).padStart(2, "0")}
                      <span className="text-muted-foreground"> / {String(count).padStart(2, "0")}</span>
                    </p>
                    <div className="flex flex-1 gap-1.5" aria-hidden>
                      {reviews.map((r, i) => (
                        <span
                          key={r.id}
                          className={cn("h-0.5 flex-1 rounded-full transition-colors duration-300", i === index ? "bg-foreground" : "bg-foreground/15")}
                        />
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => go(-1)}
                        aria-label="Previous review"
                        className="flex h-12 w-12 items-center justify-center rounded-full border border-foreground/15 transition-colors hover:border-foreground hover:bg-foreground hover:text-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <ArrowLeft className="h-4 w-4" aria-hidden />
                      </button>
                      <button
                        type="button"
                        onClick={() => go(1)}
                        aria-label="Next review"
                        className="flex h-12 w-12 items-center justify-center rounded-full border border-foreground/15 transition-colors hover:border-foreground hover:bg-foreground hover:text-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <ArrowRight className="h-4 w-4" aria-hidden />
                      </button>
                    </div>
                  </div>
                )}
              </figure>
            ) : (
              <div className="relative flex min-h-[16rem] items-center">
                <p className="font-display text-4xl leading-tight sm:text-5xl">
                  The first page is <span className="italic text-primary">still blank.</span>
                  <span className="mt-4 block font-sans text-base text-muted-foreground">
                    Be the first to sign the guest book.
                  </span>
                </p>
              </div>
            )}
          </div>
        </div>

      </div>
    </section>
  );
}
