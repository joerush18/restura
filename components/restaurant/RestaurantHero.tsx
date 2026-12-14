import { Business } from "@prisma/client";
import React from "react";
import {
  CalendarDays,
  Clock,
  MapPin,
  Phone,
  ShoppingBag,
  Star,
  UtensilsCrossed,
} from "lucide-react";

interface RestaurantHeroProps {
  business: Business & {
    availabilities: any[];
  };
  happyCustomers: number;
  menuItems: number;
  yearsExperience: number;
  averageRating: number;
  totalReviews: number;
}

const RestaurantHero = ({
  business,
  happyCustomers,
  menuItems,
  yearsExperience,
  averageRating,
  totalReviews,
}: RestaurantHeroProps) => {
  const today = new Date().toLocaleDateString("en-US", { weekday: "long" });
  const todayAvailability = business.availabilities?.find(
    (availability: any) =>
      availability.day.toLowerCase() === today.toLowerCase(),
  );

  const stats = [
    { label: "Happy customers", value: happyCustomers.toLocaleString() },
    { label: "Menu items", value: menuItems.toLocaleString() },
    {
      label: yearsExperience === 1 ? "Year serving" : "Years serving",
      value: `${yearsExperience}`,
    },
  ];

  return (
    <section className="relative isolate overflow-hidden bg-[#0B1220]">
      {/* Backdrop: the restaurant's own image, heavily dimmed for legible text */}
      {business.logo ? (
        <div
          className="absolute inset-0 -z-10 scale-110 bg-cover bg-center opacity-40 blur-sm"
          style={{ backgroundImage: `url(${business.logo})` }}
          aria-hidden
        />
      ) : null}
      <div
        className="absolute inset-0 -z-10 bg-gradient-to-br from-[#0B1220] via-[#0B1220]/90 to-primary/40"
        aria-hidden
      />

      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-20 pt-32 sm:px-6 lg:grid-cols-[1.2fr_1fr] lg:px-8 lg:pb-28 lg:pt-40">
        {/* Copy */}
        <div className="animate-fade-in-up text-white">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-white/90 backdrop-blur">
            <UtensilsCrossed className="h-3.5 w-3.5" aria-hidden />
            {business.type || "Restaurant"}
          </span>

          <h1 className="mt-5 text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
            {business.name || "Restaurant"}
          </h1>

          {business.description && (
            <p className="mt-5 max-w-xl text-base leading-relaxed text-white/75 sm:text-lg">
              {business.description}
            </p>
          )}

          {/* Rating: only real numbers. No reviews yet = say so. */}
          <div className="mt-6 flex items-center gap-3">
            {totalReviews > 0 ? (
              <>
                <div
                  className="flex items-center gap-0.5"
                  aria-label={`Rated ${averageRating.toFixed(1)} out of 5`}
                >
                  {Array.from({ length: 5 }, (_, i) => (
                    <Star
                      key={`star-${i + 1}`}
                      className={`h-4 w-4 ${
                        i < Math.round(averageRating)
                          ? "fill-amber-400 text-amber-400"
                          : "text-white/30"
                      }`}
                      aria-hidden
                    />
                  ))}
                </div>
                <span className="font-semibold">{averageRating.toFixed(1)}</span>
                <a
                  href="#reviews"
                  className="text-sm text-white/70 underline-offset-4 hover:text-white hover:underline"
                >
                  {totalReviews} {totalReviews === 1 ? "review" : "reviews"}
                </a>
              </>
            ) : (
              <span className="rounded-full bg-white/10 px-3 py-1 text-sm font-medium text-white/85">
                New on Restura
              </span>
            )}
          </div>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a
              href="#menu"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-primary px-7 text-base font-semibold text-primary-foreground shadow-elevated transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1220]"
            >
              <ShoppingBag className="h-5 w-5" aria-hidden />
              Order now
            </a>
            <a
              href="#tables"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-white/25 bg-white/10 px-7 text-base font-semibold text-white backdrop-blur transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <CalendarDays className="h-5 w-5" aria-hidden />
              Book a table
            </a>
          </div>
        </div>

        {/* Info card */}
        <div className="animate-fade-in-up rounded-3xl border border-white/10 bg-white/[0.06] p-6 text-white shadow-elevated backdrop-blur-md [animation-delay:150ms] sm:p-8">
          <div className="flex items-center gap-4">
            {business.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={business.logo}
                alt=""
                className="h-16 w-16 rounded-2xl object-cover ring-2 ring-white/15"
              />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary text-2xl font-bold text-primary-foreground">
                {(business.name || "R").charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="truncate text-lg font-bold">{business.name}</p>
              {todayAvailability ? (
                <p className="mt-0.5 flex items-center gap-1.5 text-sm text-emerald-300">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden />
                  Open today {todayAvailability.start} – {todayAvailability.end}
                </p>
              ) : (
                <p className="mt-0.5 text-sm text-white/60">Hours not listed for today</p>
              )}
            </div>
          </div>

          <ul className="mt-6 space-y-3 text-sm">
            {business.address && (
              <li className="flex items-start gap-3 text-white/80">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-white/50" aria-hidden />
                <span>{business.address}</span>
              </li>
            )}
            {business.phone && (
              <li className="flex items-center gap-3 text-white/80">
                <Phone className="h-4 w-4 shrink-0 text-white/50" aria-hidden />
                <a href={`tel:${business.phone}`} className="hover:text-white">
                  {business.phone}
                </a>
              </li>
            )}
            {todayAvailability && (
              <li className="flex items-center gap-3 text-white/80">
                <Clock className="h-4 w-4 shrink-0 text-white/50" aria-hidden />
                <span>{today}</span>
              </li>
            )}
          </ul>

          <dl className="mt-6 grid grid-cols-3 divide-x divide-white/10 rounded-2xl bg-white/[0.06]">
            {stats.map((s) => (
              <div key={s.label} className="flex flex-col-reverse px-3 py-4 text-center">
                <dt className="mt-0.5 text-xs text-white/60">{s.label}</dt>
                <dd className="text-2xl font-bold tabular-nums">{s.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
};

export default RestaurantHero;
