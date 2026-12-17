import Link from "next/link";
import DealBanner from "@restura/components/restaurant/storefront/DealBanner";
import ClubPopup from "@restura/components/restaurant/storefront/club/ClubPopup";
import { cn } from "@restura/lib/utils";
import type { HomeData } from "../types";
import { bookHref, dishHref, mapHref, menuOf, money, orderHref, Photo, Stars, todayText, topReviews, weekHours } from "../kit";

const ring = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-background";

/** Studio: a quiet grid. Thin rules, white space, a ruled menu and one coloured band for booking. */
export default function StudioHome({ data: d }: { data: HomeData }) {
  const order = orderHref(d);
  const menu = menuOf(d);
  const reviews = topReviews(d);
  const second = d.gallery.find((g) => g.src !== d.heroImage);

  return (
    <main className="pt-28">
      <section className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-5 sm:px-8 lg:grid-cols-12">
        <h1 className="text-balance break-words text-6xl leading-[0.95] sm:text-8xl lg:col-span-9 lg:text-[8rem]">{d.headline}</h1>
        <div className="flex flex-col justify-end gap-6 lg:col-span-3">
          {d.business.description && <p className="text-[17px] leading-relaxed text-muted-foreground">{d.business.description}</p>}
          <div className="flex flex-wrap gap-3">
            {order && <Link href={order} className="inline-flex h-11 items-center bg-foreground px-5 text-sm font-medium text-background transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-background active:opacity-70">Order online</Link>}
            <Link href={bookHref(d)} className={cn("inline-flex h-11 items-center border border-foreground px-5 text-sm font-medium transition-colors hover:bg-foreground hover:text-background active:opacity-70", ring)}>Book a table</Link>
          </div>
        </div>
        <dl className="grid gap-px border-y border-border text-sm sm:grid-cols-3 lg:col-span-12">
          {[
            ["Today", todayText(d).replace(/^Open today /, "")],
            d.business.address && ["Address", d.business.address],
            d.business.phone && ["Phone", d.business.phone],
          ]
            .filter((x): x is string[] => !!x)
            .map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 py-4 sm:block">
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="break-words sm:mt-1">{v}</dd>
              </div>
            ))}
        </dl>
        <DealBanner deals={d.deals.banner} bare className="lg:col-span-12" />
      </section>

      {d.heroImage && (
        <section className="mx-auto mt-10 grid max-w-7xl grid-cols-1 gap-4 px-5 sm:px-8 md:grid-cols-3">
          <Photo src={d.heroImage} alt={d.heroImageAlt} priority className={cn("aspect-[4/3]", second ? "md:col-span-2" : "md:col-span-3 md:aspect-[21/9]")} sizes="(min-width: 768px) 66vw, 100vw" />
          {second && <Photo src={second.src} alt={second.alt} className="aspect-[4/3] md:aspect-auto" sizes="(min-width: 768px) 33vw, 100vw" />}
        </section>
      )}

      {d.invite && <ClubPopup businessId={d.recordId} restaurant={d.business.name || "our"} clubUrl={`${d.base}/club`} perks={d.clubPerks} deals={d.deals.banner} />}

      <section id="menu" className="mx-auto grid max-w-7xl scroll-mt-24 grid-cols-1 gap-10 px-5 py-24 sm:px-8 lg:grid-cols-12">
        <h2 className="text-5xl leading-none lg:col-span-4">What we cook</h2>
        <div className="lg:col-span-8">
          {menu.length === 0 && <p className="text-muted-foreground">The menu is coming soon.</p>}
          {menu.map((c) => (
            <div key={c.id} className="mb-14 last:mb-0">
              <h3 className="border-b border-foreground pb-3 text-2xl">{c.title}</h3>
              <ul>
                {c.menues.map((dish) => (
                  <li key={dish.id} className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-baseline gap-x-6 border-b border-border py-5">
                    <div className="min-w-0">
                      <p className="break-words text-lg">{dish.title}</p>
                      {dish.description && <p className="mt-1 text-sm text-muted-foreground">{dish.description}</p>}
                      {d.deals.dishBadges[dish.id] && <p className="mt-1 text-sm text-primary">{d.deals.dishBadges[dish.id]}</p>}
                    </div>
                    <p className="text-xl tabular-nums" style={{ fontFamily: "var(--font-display)" }}>{money(dish.price)}</p>
                    {dish.isAvailable === false ? (
                      <span className="whitespace-nowrap text-right text-sm text-muted-foreground">Sold out</span>
                    ) : order ? (
                      <Link href={dishHref(d, dish.id)} aria-label={`Order ${dish.title}`} className={cn("w-12 text-right text-sm underline underline-offset-4 hover:text-primary", ring)}>Add</Link>
                    ) : (
                      <span className="w-12" />
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {d.sections.has("story") && d.business.description && (
        <section id="story" className="mx-auto grid max-w-7xl grid-cols-1 gap-10 border-t border-border px-5 py-24 sm:px-8 lg:grid-cols-12">
          <h2 className="text-5xl leading-none lg:col-span-4">About</h2>
          <p className="max-w-2xl text-xl leading-relaxed lg:col-span-8">{d.business.description}</p>
        </section>
      )}

      {d.sections.has("reviews") && reviews.length > 0 && (
        <section id="reviews" className="mx-auto grid max-w-7xl scroll-mt-24 grid-cols-1 gap-10 border-t border-border px-5 py-24 sm:px-8 lg:grid-cols-12">
          <h2 className="text-5xl leading-none lg:col-span-4">Guests</h2>
          <ul className="grid gap-10 sm:grid-cols-2 lg:col-span-8">
            {reviews.map((r) => (
              <li key={r.id}>
                <p className="text-2xl leading-snug" style={{ fontFamily: "var(--font-display)" }}>“{r.comment}”</p>
                <p className="mt-3 text-sm text-muted-foreground">
                  {r.customerName}, <Stars rating={r.rating} />
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="bg-primary text-primary-foreground">
        <div className="mx-auto flex max-w-7xl flex-col gap-8 px-5 py-20 sm:px-8 md:flex-row md:items-end md:justify-between">
          <h2 className="text-6xl leading-none sm:text-7xl">Stay a while. Book a table.</h2>
          <Link href={bookHref(d)} className={cn("inline-flex h-12 shrink-0 items-center self-start bg-primary-foreground px-6 text-sm font-medium text-primary transition-opacity hover:opacity-90 md:self-auto", "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-primary")}>Choose a time</Link>
        </div>
      </section>

      <section id="contact" className="mx-auto grid max-w-7xl scroll-mt-24 grid-cols-1 gap-10 px-5 py-20 sm:px-8 lg:grid-cols-12">
        <h2 className="text-5xl leading-none lg:col-span-4">Hours</h2>
        <div className="grid gap-10 sm:grid-cols-2 lg:col-span-8">
          <dl className="grid grid-cols-[auto_1fr] gap-x-8 gap-y-2 text-sm">
            {weekHours(d).map((h) => (
              <div key={h.day} className={cn("contents", h.today && "font-semibold")}>
                <dt>{h.day}</dt>
                <dd className="tabular-nums text-muted-foreground">{h.text}</dd>
              </div>
            ))}
          </dl>
          {d.business.address && (
            <a href={mapHref(d.business.address)} target="_blank" rel="noreferrer" className={cn("break-words text-lg underline underline-offset-4 hover:text-primary", ring)}>{d.business.address}</a>
          )}
        </div>
      </section>
    </main>
  );
}
