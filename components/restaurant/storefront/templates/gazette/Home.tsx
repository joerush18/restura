import Link from "next/link";
import DealBanner from "@restura/components/restaurant/storefront/DealBanner";
import ClubPopup from "@restura/components/restaurant/storefront/club/ClubPopup";
import { cn } from "@restura/lib/utils";
import type { HomeData } from "../types";
import { bookHref, dishHref, mapHref, menuOf, money, orderHref, Photo, Stars, todayText, topReviews, weekHours } from "../kit";
import { TabbedMenu } from "../kit-client";

const ring = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background";
const price = { fontFamily: "var(--font-price)" };

/** Gazette: the front page of a local paper. A flag, double rules, the menu as ruled price listings. */
export default function GazetteHome({ data: d }: { data: HomeData }) {
  const order = orderHref(d);
  const menu = menuOf(d);
  const reviews = topReviews(d);
  const display = { fontFamily: "var(--font-display)" };

  return (
    <main className="mx-auto max-w-6xl px-5 pb-20 pt-24 sm:px-10">
      <p className="py-3 text-sm text-muted-foreground">{todayText(d)}</p>
      <div className="h-[5px] border-y border-foreground/70" aria-hidden />

      <section className="pb-14 pt-8">
        <h1 className="text-balance break-words text-6xl leading-none sm:text-8xl lg:text-[6.5rem]">{d.headline}</h1>
        <div className="mb-8 mt-6 h-[3px] bg-border" aria-hidden />
        <div className="grid grid-cols-1 gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <div className="flex flex-col gap-6">
            {d.business.description && <p className="text-[22px] leading-snug">{d.business.description}</p>}
            <DealBanner deals={d.deals.banner} bare />
            <div className="flex flex-wrap gap-3" style={display}>
              {order && <Link href={order} className="inline-flex h-12 items-center bg-foreground px-5 font-bold text-background transition-colors hover:bg-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background active:opacity-80">Order pickup</Link>}
              <Link href={bookHref(d)} className={cn("inline-flex h-12 items-center border-y border-foreground px-5 font-bold transition-colors hover:text-primary active:opacity-80", ring)}>Book a table</Link>
            </div>
            <dl className="divide-y divide-border border-t border-foreground/70 text-[15px]">
              {d.business.address && (
                <div className="py-3">
                  <dt className="text-muted-foreground">Address</dt>
                  <dd className="break-words">{d.business.address}</dd>
                </div>
              )}
              {d.business.phone && (
                <div className="py-3">
                  <dt className="text-muted-foreground">Telephone</dt>
                  <dd>{d.business.phone}</dd>
                </div>
              )}
            </dl>
          </div>
          {d.heroImage ? (
            <figure>
              <Photo src={d.heroImage} alt={d.heroImageAlt} priority className="aspect-[3/2] grayscale-[15%]" sizes="(min-width: 768px) 44rem, 100vw" />
              <figcaption className="mt-2 text-sm text-muted-foreground">{d.heroImageAlt}</figcaption>
            </figure>
          ) : (
            <div className="hidden md:block" />
          )}
        </div>
      </section>

      {d.invite && <ClubPopup businessId={d.recordId} restaurant={d.business.name || "our"} clubUrl={`${d.base}/club`} perks={d.clubPerks} deals={d.deals.banner} />}

      <section id="menu" className="scroll-mt-24 border-t-[3px] border-foreground pt-6">
        <h2 className="text-5xl">The bill of fare</h2>
        {menu.length === 0 ? (
          <p className="mt-6 text-muted-foreground">Today’s listings are still being set.</p>
        ) : (
          <div className="mt-6">
            <TabbedMenu
              tabs={menu.map((c) => ({ id: c.id, title: c.title }))}
              listClass="-mx-5 border-b border-border px-5 sm:mx-0 sm:px-0"
              tabClass="h-11 shrink-0 border-b-[3px] px-1 mr-5 text-[15px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              activeClass="border-primary text-foreground"
              idleClass="border-transparent text-muted-foreground hover:text-foreground"
            >
              {menu.map((c) => (
                <ul key={c.id} className="mt-4 grid grid-cols-1 gap-x-12 md:grid-cols-2">
                  {c.menues.map((dish) => (
                    <li key={dish.id} className="border-b border-border py-4">
                      <div className="flex items-baseline gap-3">
                        <h3 className="min-w-0 break-words text-xl" style={display}>
                          {order && dish.isAvailable !== false ? (
                            <Link href={dishHref(d, dish.id)} className={cn("hover:text-primary hover:underline", ring)}>{dish.title}</Link>
                          ) : (
                            dish.title
                          )}
                        </h3>
                        <span className="mb-1 flex-1 border-b border-dotted border-foreground/40" aria-hidden />
                        <span className="tabular-nums text-primary" style={price}>{dish.isAvailable === false ? "Sold out" : money(dish.price)}</span>
                      </div>
                      {dish.description && <p className="mt-1 text-[15px] text-muted-foreground">{dish.description}</p>}
                      {d.deals.dishBadges[dish.id] && <p className="mt-1 text-sm font-semibold text-primary" style={price}>{d.deals.dishBadges[dish.id]}</p>}
                    </li>
                  ))}
                </ul>
              ))}
            </TabbedMenu>
          </div>
        )}
      </section>

      <div className="mt-16 grid grid-cols-1 gap-12 border-t-[3px] border-foreground pt-6 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div>
          {d.sections.has("story") && d.business.description && (
            <section id="story">
              <h2 className="text-4xl">From the kitchen</h2>
              <p className="mt-4 text-lg leading-relaxed [column-gap:2.5rem] md:columns-2">{d.business.description}</p>
            </section>
          )}
          {d.sections.has("reviews") && reviews.length > 0 && (
            <section id="reviews" className="mt-12 scroll-mt-24">
              <h2 className="text-4xl">Letters to the kitchen</h2>
              <ul className="mt-4 divide-y divide-border">
                {reviews.map((r) => (
                  <li key={r.id} className="py-5">
                    <p className="text-lg italic leading-relaxed">“{r.comment}”</p>
                    <p className="mt-2 text-sm" style={price}>
                      {r.customerName}, <Stars rating={r.rating} className="text-primary" />
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {d.sections.has("gallery") && (
            <section className="mt-12 grid grid-cols-3 gap-3">
              {d.gallery.slice(0, 3).map((g) => (
                <Photo key={g.src} src={g.src} alt={g.alt} className="aspect-square" sizes="(min-width: 768px) 14rem, 33vw" />
              ))}
            </section>
          )}
        </div>
        <aside id="contact" className="scroll-mt-24">
          <h2 className="text-4xl">Hours</h2>
          <dl className="mt-4 divide-y divide-border border-t border-foreground/70 text-[15px]" style={price}>
            {weekHours(d).map((h) => (
              <div key={h.day} className={cn("flex justify-between gap-4 py-2", h.today && "font-bold")}>
                <dt>{h.day}</dt>
                <dd className="tabular-nums">{h.text}</dd>
              </div>
            ))}
          </dl>
          {d.business.address && (
            <a href={mapHref(d.business.address)} target="_blank" rel="noreferrer" className={cn("mt-6 block break-words underline underline-offset-4 hover:text-primary", ring)}>Directions to {d.business.address}</a>
          )}
        </aside>
      </div>
    </main>
  );
}
