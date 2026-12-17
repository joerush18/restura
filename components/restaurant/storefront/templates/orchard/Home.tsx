import Link from "next/link";
import DealBanner from "@restura/components/restaurant/storefront/DealBanner";
import ClubPopup from "@restura/components/restaurant/storefront/club/ClubPopup";
import { cn } from "@restura/lib/utils";
import type { HomeData } from "../types";
import { bookHref, dishHref, mapHref, menuOf, money, orderHref, Photo, Stars, topReviews, weekHours } from "../kit";

const ring = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background";
const display = { fontFamily: "var(--font-display)" };

/** Orchard: farm to table. A full-bleed photograph, then the menu as a field guide of large dish names. */
export default function OrchardHome({ data: d }: { data: HomeData }) {
  const order = orderHref(d);
  const menu = menuOf(d);
  const reviews = topReviews(d);
  const figures = [
    d.todayHours && { value: d.todayHours.end, label: "Open until today" },
    { value: String(d.allDishes.length), label: d.allDishes.length === 1 ? "Dish on the menu" : "Dishes on the menu" },
    d.reviewStats.total > 0 && { value: d.reviewStats.averageRating.toFixed(1), label: `From ${d.reviewStats.total} ${d.reviewStats.total === 1 ? "review" : "reviews"}` },
  ].filter((x): x is { value: string; label: string } => !!x);

  return (
    <main>
      <section className="relative isolate flex min-h-[45rem] flex-col justify-end overflow-hidden">
        <Photo src={d.heroImage} alt={d.heroImageAlt} priority sizes="100vw" className="absolute inset-0 -z-20" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-background via-background/70 to-background/30" aria-hidden />
        <div className="mx-auto w-full max-w-6xl px-5 pb-20 pt-40 sm:px-10">
          <h1 className="max-w-4xl text-balance break-words text-6xl leading-[1.04] sm:text-8xl">{d.headline}</h1>
          {d.business.description && <p className="mt-5 max-w-xl text-xl">{d.business.description}</p>}
          <DealBanner deals={d.deals.banner} bare className="mt-6" />
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={bookHref(d)} className="inline-flex h-12 items-center rounded-full bg-primary px-7 font-bold text-primary-foreground transition-colors hover:bg-primary/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background active:opacity-80">Book a table</Link>
            {order && <Link href={order} className={cn("inline-flex h-12 items-center rounded-full border-[1.5px] border-primary px-7 font-bold text-primary transition-colors hover:bg-primary/10 active:opacity-80", ring)}>Order pickup</Link>}
          </div>
        </div>
      </section>

      {d.invite && <ClubPopup businessId={d.recordId} restaurant={d.business.name || "our"} clubUrl={`${d.base}/club`} perks={d.clubPerks} deals={d.deals.banner} />}

      <section className="border-y border-border">
        <dl className="mx-auto grid max-w-6xl grid-cols-1 divide-y divide-border px-5 sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:px-10">
          {figures.map((f) => (
            <div key={f.label} className="py-8 sm:px-8 sm:first:pl-0">
              <dd className="text-5xl tabular-nums text-primary" style={display}>{f.value}</dd>
              <dt className="mt-2 text-muted-foreground">{f.label}</dt>
            </div>
          ))}
        </dl>
      </section>

      <section id="menu" className="mx-auto max-w-6xl scroll-mt-24 px-5 py-24 sm:px-10">
        <h2 className="text-5xl sm:text-6xl">The menu</h2>
        {menu.length === 0 && <p className="mt-6 text-muted-foreground">This season’s menu is on its way.</p>}
        {menu.map((c) => (
          <div key={c.id} className="mt-14">
            <h3 className="inline-block rounded-full bg-primary px-4 py-1 text-sm font-bold text-primary-foreground" style={{ fontFamily: "var(--font-sans)" }}>{c.title}</h3>
            <ul className="mt-4 divide-y divide-border border-y border-border">
              {c.menues.map((dish) => (
                <li key={dish.id} className="grid grid-cols-1 gap-x-10 gap-y-2 py-7 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto] md:items-baseline">
                  <p className="break-words text-3xl sm:text-4xl" style={display}>{dish.title}</p>
                  <div className="text-muted-foreground">
                    {dish.description}
                    {d.deals.dishBadges[dish.id] && <span className="block font-semibold text-primary">{d.deals.dishBadges[dish.id]}</span>}
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-xl tabular-nums">{money(dish.price)}</span>
                    {dish.isAvailable === false ? (
                      <span className="text-sm text-muted-foreground">Sold out</span>
                    ) : order ? (
                      <Link href={dishHref(d, dish.id)} aria-label={`Order ${dish.title}`} className={cn("inline-flex h-10 items-center rounded-full border border-primary px-4 text-sm font-bold text-primary hover:bg-primary hover:text-primary-foreground", ring)}>Order</Link>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      {d.sections.has("gallery") && (
        <section className="mx-auto grid max-w-6xl grid-cols-1 gap-4 px-5 pb-24 sm:grid-cols-3 sm:px-10 [&>*:first-child]:min-h-[20rem]">
          {d.gallery.slice(0, 3).map((g, i) => (
            <Photo key={g.src} src={g.src} alt={g.alt} className={cn("rounded-3xl", i === 0 ? "aspect-[4/5] sm:col-span-2 sm:row-span-2 sm:aspect-auto" : "aspect-[4/3]")} sizes="(min-width: 640px) 40vw, 100vw" />
          ))}
        </section>
      )}

      {d.sections.has("story") && d.business.description && (
        <section id="story" className="dark bg-background text-foreground">
          <div className="mx-auto max-w-3xl px-5 py-24 sm:px-10">
            <h2 className="text-5xl">Where it comes from</h2>
            <p className="mt-6 text-xl leading-relaxed text-foreground/85">{d.business.description}</p>
          </div>
        </section>
      )}

      {d.sections.has("reviews") && reviews.length > 0 && (
        <section id="reviews" className="mx-auto max-w-6xl scroll-mt-24 px-5 py-24 sm:px-10">
          <h2 className="text-5xl">From the table</h2>
          <ul className="mt-10 grid gap-10 md:grid-cols-3">
            {reviews.map((r) => (
              <li key={r.id} className="border-t border-primary pt-6">
                <p className="text-xl leading-snug" style={display}>“{r.comment}”</p>
                <p className="mt-4 text-sm text-muted-foreground">
                  <Stars rating={r.rating} className="mr-2 text-primary" />
                  {r.customerName}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section id="contact" className="scroll-mt-24 border-t border-border">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 py-24 sm:px-10 md:grid-cols-2">
          <div>
            <h2 className="text-6xl">Come and eat</h2>
            {d.business.address && <a href={mapHref(d.business.address)} target="_blank" rel="noreferrer" className={cn("mt-6 block break-words text-xl underline decoration-primary underline-offset-4", ring)}>{d.business.address}</a>}
            {d.business.phone && <a href={`tel:${d.business.phone}`} className={cn("mt-2 block text-xl", ring)}>{d.business.phone}</a>}
          </div>
          <dl className="grid grid-cols-[auto_1fr] gap-x-8 gap-y-2 self-end">
            {weekHours(d).map((h) => (
              <div key={h.day} className={cn("contents", h.today && "text-primary")}>
                <dt>{h.day}</dt>
                <dd className="tabular-nums">{h.text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </main>
  );
}
