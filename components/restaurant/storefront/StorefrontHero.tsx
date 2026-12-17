import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowDownRight, ArrowRight, Clock, MapPin } from "lucide-react";

interface StorefrontHeroProps {
  business: { name: string | null; type: string | null; description: string | null; address: string | null; logo: string | null; createdAt: Date };
  heroImage?: string;
  heroImageAlt?: string;
  todayHours?: { start: string; end: string } | null;
  stats: { label: string; value: string }[];
  rating: { average: number; total: number };
  base: string;
  /** Deals strip, shown just above the order buttons. */
  deals?: React.ReactNode;
  /** False until the restaurant takes online orders: no "Order online" links. */
  ordering?: boolean;
  /** The owner's headline; defaults to the restaurant name. */
  headline?: string;
}

/** Split the name so the last word can carry the italic accent. */
function splitName(name: string) {
  const words = name.trim().split(/\s+/);
  if (words.length < 2) return { lead: name, accent: "" };
  return { lead: words.slice(0, -1).join(" "), accent: words[words.length - 1] };
}

export default function StorefrontHero({
  business,
  heroImage,
  heroImageAlt,
  todayHours,
  stats,
  rating,
  base,
  deals,
  ordering = true,
  headline,
}: StorefrontHeroProps) {
  const name = headline || business.name || "Restaurant";
  const { lead, accent } = splitName(name);
  const est = new Date(business.createdAt).getFullYear();
  // Stored as an enum-like value, e.g. "CLOUD_KITCHEN" -> "Cloud kitchen"
  const type = business.type
    ? business.type.replace(/_/g, " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase())
    : "Kitchen & Table";

  return (
    <section id="top" className="paper-grain relative overflow-hidden pt-28 sm:pt-32">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 pb-16 sm:px-8 lg:grid-cols-12 lg:gap-8 lg:pb-24">
        {/* Copy */}
        <div className="animate-fade-in-up lg:col-span-7 lg:pt-10">
          <p className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-semibold uppercase tracking-[0.25em] text-highlight">
            <span>Est. {est}</span>
            <span className="h-px w-8 bg-highlight/60" aria-hidden />
            <span>{type}</span>
          </p>

          <h1 className="mt-6 text-[clamp(3.25rem,9vw,8.5rem)] font-semibold leading-[0.9] text-foreground">
            {lead}
            {accent && (
              <>
                <br />
                <em className="font-normal italic text-primary">{accent}</em>
              </>
            )}
          </h1>

          {business.description && (
            <p className="mt-8 max-w-lg text-lg leading-relaxed text-muted-foreground">
              {business.description}
            </p>
          )}

          {deals}

          <div className="mt-10 flex flex-wrap items-center gap-4">
            {ordering && <Link
              href={`${base}/order`}
              className="group inline-flex h-14 items-center gap-3 rounded-full bg-primary pl-7 pr-2 text-base font-semibold text-primary-foreground shadow-elevated transition-colors hover:bg-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              Order online
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-foreground/15 transition-transform group-hover:translate-x-0.5">
                <ArrowRight className="h-5 w-5" aria-hidden />
              </span>
            </Link>}
            <Link
              href={`${base}/reserve`}
              className="inline-flex h-14 items-center rounded-full border border-foreground/80 px-7 text-base font-semibold transition-colors hover:bg-foreground hover:text-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              Book a table
            </Link>
          </div>

          <div className="mt-10 flex flex-wrap gap-x-8 gap-y-3 text-sm text-muted-foreground">
            {todayHours ? (
              <span className="inline-flex items-center gap-2">
                <span className="relative flex h-2.5 w-2.5" aria-hidden>
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500/60" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-600" />
                </span>
                <Clock className="h-4 w-4" aria-hidden />
                Open today {todayHours.start} – {todayHours.end}
              </span>
            ) : null}
            {business.address && (
              <span className="inline-flex items-center gap-2">
                <MapPin className="h-4 w-4" aria-hidden />
                {business.address}
              </span>
            )}
          </div>
        </div>

        {/* Arched image + rotating badge */}
        <div className="relative mx-auto w-full max-w-md animate-fade-in-up [animation-delay:150ms] lg:col-span-5 lg:max-w-none">
          <div className="relative aspect-[4/5] overflow-hidden rounded-t-[999px] rounded-b-[2rem] bg-night shadow-elevated">
            {heroImage ? (
              <Image
                src={heroImage}
                alt={heroImageAlt || name}
                fill
                priority
                sizes="(min-width: 1024px) 40vw, 90vw"
                className="object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center">
                <span className="font-display text-[12rem] italic leading-none text-night-foreground/90">
                  {name.charAt(0)}
                </span>
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-night/40 via-transparent to-transparent" aria-hidden />
          </div>

          {ordering && <Link
            href={`${base}/order`}
            className="absolute -left-4 bottom-10 flex h-32 w-32 items-center justify-center rounded-full bg-background shadow-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:-left-10 sm:h-36 sm:w-36"
            aria-label="Order online"
          >
            <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full animate-spin-slow" aria-hidden>
              <defs>
                <path id="hero-badge-circle" d="M50,50 m-37,0 a37,37 0 1,1 74,0 a37,37 0 1,1 -74,0" />
              </defs>
              <text className="fill-foreground text-[9.5px] font-semibold uppercase tracking-[0.3em]">
                <textPath href="#hero-badge-circle">Order online · Book a table · </textPath>
              </text>
            </svg>
            <ArrowDownRight className="h-6 w-6 text-primary" aria-hidden />
          </Link>}

          {rating.total > 0 && (
            <div className="absolute -right-2 top-10 rounded-2xl bg-background px-4 py-3 shadow-elevated sm:-right-6">
              <p className="font-display text-3xl font-semibold leading-none tabular-nums">
                {rating.average.toFixed(1)}
                <span className="text-base text-muted-foreground">/5</span>
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {rating.total} {rating.total === 1 ? "review" : "reviews"}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Stats rule */}
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <dl className="grid grid-cols-3 border-y border-foreground/15">
          {stats.map((s, i) => (
            <div
              key={s.label}
              className={`flex flex-col-reverse gap-1 py-6 sm:py-8 ${i > 0 ? "border-l border-foreground/15 pl-4 sm:pl-8" : ""}`}
            >
              <dt className="text-xs uppercase tracking-[0.2em] text-muted-foreground">{s.label}</dt>
              <dd className="font-display text-4xl font-semibold tabular-nums sm:text-5xl">{s.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
