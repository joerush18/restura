import Link from "next/link";
import { Plus } from "lucide-react";
import DealBanner from "@restura/components/restaurant/storefront/DealBanner";
import ClubPopup from "@restura/components/restaurant/storefront/club/ClubPopup";
import { cn } from "@restura/lib/utils";
import type { HomeData } from "../types";
import { bookHref, dishHref, mapHref, menuOf, money, orderHref, Photo, Stars, todayText, popularOf, topReviews, weekHours } from "../kit";
import { BasketBar, TabbedMenu } from "../kit-client";

/** Corner: ordering first. A warm hero card, category pills, photo dish cards and a basket bar. */
/** Every interactive element gets this ring; it appears instantly. */
const focusRing = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

export default function CornerHome({ data: d }: { data: HomeData }) {
  const order = orderHref(d);
  const menu = menuOf(d);
  const popular = popularOf(d);
  const tabs = [...(popular.length ? [{ id: "popular", title: "Popular" }] : []), ...menu.map((c) => ({ id: c.id, title: c.title }))];
  const panels = [...(popular.length ? [popular] : []), ...menu.map((c) => c.menues)];
  const reviews = topReviews(d);
  const button = cn("inline-flex h-12 items-center justify-center rounded-full px-7 text-base font-bold transition-colors", focusRing);

  return (
    <main className="pb-24 pt-24">
      <section className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="flex flex-col gap-10 rounded-[2rem] bg-secondary p-8 sm:p-12 lg:flex-row lg:items-center">
          <div className="min-w-0 flex-1">
            <h1 className="text-balance break-words text-5xl font-extrabold leading-none sm:text-7xl">{d.headline}</h1>
            {d.business.description && <p className="mt-5 max-w-md text-lg leading-relaxed text-muted-foreground">{d.business.description}</p>}
            <DealBanner deals={d.deals.banner} bare className="mt-6" />
            <div className="mt-7 flex flex-wrap gap-3">
              {order && <Link href={order} className={cn(button, "bg-primary text-primary-foreground hover:bg-primary/90 active:translate-y-px")}>Start your order</Link>}
              <Link href={bookHref(d)} className="inline-flex h-12 items-center justify-center rounded-full bg-card px-7 text-base font-bold text-foreground transition-colors hover:bg-card/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:translate-y-px">Book a table</Link>
            </div>
            <p className="mt-5 text-sm text-muted-foreground">
              {d.reviewStats.total > 0 && (
                <>
                  <Stars rating={d.reviewStats.averageRating} className="text-primary" /> {d.reviewStats.averageRating.toFixed(1)} from {d.reviewStats.total} {d.reviewStats.total === 1 ? "review" : "reviews"}.{" "}
                </>
              )}
              {todayText(d)}.
            </p>
          </div>
          <Photo src={d.heroImage} alt={d.heroImageAlt} priority className="aspect-square w-full rounded-[1.75rem] lg:w-[26rem]" sizes="(min-width: 1024px) 26rem, 100vw" />
        </div>
      </section>

      {d.invite && <ClubPopup businessId={d.recordId} restaurant={d.business.name || "our"} clubUrl={`${d.base}/club`} perks={d.clubPerks} deals={d.deals.banner} />}

      <section id="menu" className="mx-auto max-w-6xl scroll-mt-24 px-5 pt-16 sm:px-8">
        <h2 className="text-3xl font-extrabold sm:text-4xl">What we’re cooking</h2>
        {panels.length === 0 ? (
          <p className="mt-6 text-muted-foreground">The menu is on its way. Check back soon.</p>
        ) : (
          <div className="mt-6">
            <TabbedMenu
              tabs={tabs}
              listClass="-mx-5 px-5 sm:mx-0 sm:px-0"
              tabClass="h-11 shrink-0 rounded-full px-5 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              activeClass="bg-foreground text-background"
              idleClass="bg-secondary text-foreground hover:bg-secondary/70"
            >
              {panels.map((dishes, i) => (
                <ul key={tabs[i].id} className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {dishes.map((dish) => (
                    <li key={dish.id} className="flex flex-col overflow-hidden rounded-3xl bg-card">
                      <Photo src={dish.image} alt={dish.title} className="aspect-[4/3]" sizes="(min-width: 1024px) 22rem, (min-width: 640px) 50vw, 100vw" />
                      <div className="flex flex-1 items-start gap-4 p-5">
                        <div className="min-w-0 flex-1">
                          <h3 className="break-words text-lg font-bold" style={{ fontFamily: "var(--font-sans)" }}>{dish.title}</h3>
                          {dish.description && <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{dish.description}</p>}
                          <p className="mt-3 font-bold tabular-nums">{money(dish.price)}{d.deals.dishBadges[dish.id] && <span className="ml-2 text-sm font-semibold text-primary">{d.deals.dishBadges[dish.id]}</span>}</p>
                        </div>
                        {dish.isAvailable === false ? (
                          <span className="text-sm font-semibold text-muted-foreground">Sold out</span>
                        ) : order ? (
                          <Link href={dishHref(d, dish.id)} aria-label={`Order ${dish.title}`} className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition-transform hover:scale-105 active:scale-95 motion-reduce:transition-none motion-reduce:hover:scale-100", focusRing)}>
                            <Plus className="h-5 w-5" aria-hidden />
                          </Link>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
              ))}
            </TabbedMenu>
          </div>
        )}
      </section>

      <section id="story" className="mx-auto mt-16 grid max-w-6xl gap-5 px-5 sm:px-8 md:grid-cols-3">
        {[
          order && { title: "Pick up", text: "Order online, pay, and collect at the counter." },
          { title: "Eat in", text: "Book a table, or scan the code on your table to order." },
          d.business.address && { title: "Find us", text: d.business.address, href: mapHref(d.business.address) },
        ]
          .filter((x): x is { title: string; text: string; href?: string } => !!x)
          .map((x) => (
            <div key={x.title} className="rounded-3xl bg-secondary p-6">
              <h3 className="text-xl font-extrabold">{x.title}</h3>
              {x.href ? (
                <a href={x.href} target="_blank" rel="noreferrer" className={cn("mt-2 block break-words text-muted-foreground underline underline-offset-4 hover:text-foreground", focusRing)}>{x.text}</a>
              ) : (
                <p className="mt-2 text-muted-foreground">{x.text}</p>
              )}
            </div>
          ))}
      </section>

      {d.sections.has("story") && d.business.description && (
        <section className="mx-auto mt-16 max-w-3xl px-5 text-center sm:px-8">
          <h2 className="text-3xl font-extrabold">About us</h2>
          <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{d.business.description}</p>
        </section>
      )}

      {d.sections.has("gallery") && (
        <section className="mx-auto mt-16 grid max-w-6xl grid-cols-2 gap-4 px-5 sm:px-8 md:grid-cols-4">
          {d.gallery.slice(0, 4).map((g) => (
            <Photo key={g.src} src={g.src} alt={g.alt} className="aspect-square rounded-3xl" sizes="(min-width: 768px) 25vw, 50vw" />
          ))}
        </section>
      )}

      {d.sections.has("reviews") && reviews.length > 0 && (
        <section id="reviews" className="mx-auto mt-16 max-w-6xl scroll-mt-24 px-5 sm:px-8">
          <h2 className="text-3xl font-extrabold">Guests say</h2>
          <ul className="mt-6 grid gap-5 md:grid-cols-3">
            {reviews.map((r) => (
              <li key={r.id} className="rounded-3xl bg-card p-6">
                <Stars rating={r.rating} className="text-primary" />
                <p className="mt-3 line-clamp-5 leading-relaxed">“{r.comment}”</p>
                <p className="mt-4 text-sm font-bold">{r.customerName}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section id="contact" className="mx-auto mt-16 max-w-6xl scroll-mt-24 px-5 sm:px-8">
        <div className="grid gap-8 rounded-[2rem] bg-foreground p-8 text-background sm:p-12 md:grid-cols-2">
          <div>
            <h2 className="text-3xl font-extrabold">Come by</h2>
            {d.business.address && <p className="mt-4 break-words text-lg">{d.business.address}</p>}
            {d.business.phone && <a href={`tel:${d.business.phone}`} className={cn("mt-2 inline-block text-lg underline underline-offset-4", focusRing)}>{d.business.phone}</a>}
          </div>
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 text-sm">
            {weekHours(d).map((h) => (
              <div key={h.day} className={cn("contents", h.today && "font-bold")}>
                <dt>{h.day}</dt>
                <dd className="tabular-nums opacity-80">{h.text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {order && <BasketBar orderHref={order} className="rounded-full bg-foreground py-2 pl-6 pr-2 font-bold text-background shadow-lg" buttonClass={cn("inline-flex h-11 items-center rounded-full bg-primary px-5 text-primary-foreground", focusRing)} />}
    </main>
  );
}
