import Link from "next/link";
import DealBanner from "@restura/components/restaurant/storefront/DealBanner";
import ClubPopup from "@restura/components/restaurant/storefront/club/ClubPopup";
import { cn } from "@restura/lib/utils";
import type { HomeData } from "../types";
import { bookHref, dishHref, mapHref, menuOf, money, orderHref, Photo, Stars, topReviews, weekHours } from "../kit";
import { LiveBasket, TabbedMenu } from "../kit-client";

const ring = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-background";
/** Card-stock button: an ink edge underneath that the button presses down onto. */
const stock = "inline-flex h-12 items-center justify-center rounded-[var(--radius-control)] border-2 border-foreground px-6 font-semibold shadow-[0_4px_0_hsl(var(--foreground))] transition-transform active:translate-y-1 active:shadow-none motion-reduce:transition-none";

/** Bakehouse: warm card stock and butter yellow. The first screen is the pickup order itself. */
export default function BakehouseHome({ data: d }: { data: HomeData }) {
  const order = orderHref(d);
  const menu = menuOf(d);
  const reviews = topReviews(d);

  return (
    <main className="pt-24">
      <section className="bg-secondary pb-20 [clip-path:polygon(0_0,100%_0,100%_100%,95%_97%,90%_100%,85%_97%,80%_100%,75%_97%,70%_100%,65%_97%,60%_100%,55%_97%,50%_100%,45%_97%,40%_100%,35%_97%,30%_100%,25%_97%,20%_100%,15%_97%,10%_100%,5%_97%,0_100%)]">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 pt-10 sm:px-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
          <div className="min-w-0">
            <h1 className="text-balance break-words text-5xl leading-[1.02] sm:text-7xl">{d.headline}</h1>
            {d.business.description && <p className="mt-5 max-w-md text-lg text-muted-foreground">{d.business.description}</p>}
            <DealBanner deals={d.deals.banner} bare className="mt-6" />
            <div className="mt-8 flex flex-wrap gap-4">
              {order && <Link href={order} className="inline-flex h-12 items-center justify-center rounded-[var(--radius-control)] border-2 border-foreground bg-primary px-6 font-semibold text-primary-foreground shadow-[0_4px_0_hsl(var(--foreground))] transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-background active:translate-y-1 active:shadow-none motion-reduce:transition-none">Start an order</Link>}
              <Link href={bookHref(d)} className={cn(stock, "bg-card", ring)}>Book a table</Link>
            </div>
          </div>
          {order ? (
            <div className="rounded-[var(--radius-card)] border-2 border-foreground bg-card p-6 shadow-[0_6px_0_hsl(var(--foreground))] sm:p-8">
              <h2 className="text-2xl">Your pickup</h2>
              <p className="mt-1 text-muted-foreground">{d.todayHours ? `Pickup today until ${d.todayHours.end}` : "Closed today. Order ahead for another day."}</p>
              <LiveBasket
                orderHref={order}
                className="mt-6"
                lineClass="border-b border-dashed border-border pb-2"
                totalClass="text-lg font-semibold"
                buttonClass={cn(stock, "mt-6 w-full bg-primary text-primary-foreground", ring)}
                cta="Pay and pick up"
                empty={
                  <>
                    <p className="border-y border-dashed border-border py-4 text-muted-foreground">Nothing in your order yet. Add something from the menu below.</p>
                    <Link href={order} className={cn(stock, "mt-6 w-full bg-primary text-primary-foreground", ring)}>See what’s ready</Link>
                  </>
                }
              />
            </div>
          ) : (
            <Photo src={d.heroImage} alt={d.heroImageAlt} priority className="aspect-square rounded-[var(--radius-card)] border-2 border-foreground" sizes="(min-width: 1024px) 28rem, 100vw" />
          )}
        </div>
      </section>

      {d.invite && <ClubPopup businessId={d.recordId} restaurant={d.business.name || "our"} clubUrl={`${d.base}/club`} perks={d.clubPerks} deals={d.deals.banner} />}

      <section id="menu" className="mx-auto max-w-6xl scroll-mt-24 px-5 py-20 sm:px-8">
        <h2 className="text-4xl sm:text-5xl">On the menu today</h2>
        {menu.length === 0 ? (
          <p className="mt-6 text-muted-foreground">Fresh out of the oven soon. Check back later.</p>
        ) : (
          <div className="mt-6">
            <TabbedMenu
              tabs={menu.map((c) => ({ id: c.id, title: c.title }))}
              listClass="-mx-5 px-5 pb-3 sm:mx-0 sm:px-0"
              tabClass="h-11 shrink-0 rounded-[var(--radius-control)] border-2 border-foreground px-5 font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2"
              activeClass="bg-foreground text-background"
              idleClass="bg-card hover:bg-secondary"
            >
              {menu.map((c) => (
                <ul key={c.id} className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {c.menues.map((dish) => (
                    <li key={dish.id} className="flex flex-col overflow-hidden rounded-[var(--radius-card)] border-2 border-foreground bg-card">
                      <Photo src={dish.image} alt={dish.title} className="aspect-[4/3] border-b-2 border-foreground" sizes="(min-width: 1024px) 22rem, (min-width: 640px) 50vw, 100vw" />
                      <div className="flex flex-1 flex-col p-5">
                        <h3 className="break-words text-xl">{dish.title}</h3>
                        {dish.description && <p className="mt-1 text-muted-foreground">{dish.description}</p>}
                        {d.deals.dishBadges[dish.id] && <p className="mt-1 text-sm font-semibold text-highlight">{d.deals.dishBadges[dish.id]}</p>}
                        <div className="mt-auto flex items-center justify-between gap-4 pt-4">
                          <span className="text-lg font-semibold tabular-nums">{money(dish.price)}</span>
                          {dish.isAvailable === false ? (
                            <span className="text-muted-foreground">Sold out</span>
                          ) : order ? (
                            <Link href={dishHref(d, dish.id)} aria-label={`Add ${dish.title}`} className={cn(stock, "h-10 bg-primary px-5 text-primary-foreground", ring)}>Add</Link>
                          ) : null}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              ))}
            </TabbedMenu>
          </div>
        )}
      </section>

      {d.sections.has("gallery") && (
        <section className="mx-auto grid max-w-6xl grid-cols-2 gap-5 px-5 pb-20 sm:px-8 md:grid-cols-4">
          {d.gallery.slice(0, 4).map((g) => (
            <Photo key={g.src} src={g.src} alt={g.alt} className="aspect-square rounded-[var(--radius-card)] border-2 border-foreground" sizes="(min-width: 768px) 25vw, 50vw" />
          ))}
        </section>
      )}

      {d.sections.has("reviews") && reviews.length > 0 && (
        <section id="reviews" className="mx-auto max-w-6xl scroll-mt-24 px-5 pb-20 sm:px-8">
          <h2 className="text-4xl sm:text-5xl">Guests keep coming back</h2>
          <ul className="mt-8 grid gap-5 md:grid-cols-3">
            {reviews.map((r) => (
              <li key={r.id} className="rounded-[var(--radius-card)] border-2 border-foreground bg-card p-6">
                <Stars rating={r.rating} className="text-highlight" />
                <p className="mt-3 line-clamp-5 text-lg">“{r.comment}”</p>
                <p className="mt-4 font-semibold">{r.customerName}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section id="contact" className="dark scroll-mt-24 bg-background text-foreground">
        <div id="story" className="mx-auto grid max-w-6xl gap-10 px-5 py-20 sm:px-8 md:grid-cols-2">
          <div>
            <h2 className="text-4xl sm:text-5xl">Eat in with us</h2>
            {d.sections.has("story") && d.business.description && <p className="mt-4 max-w-md text-lg text-muted-foreground">{d.business.description}</p>}
            {d.business.address && <a href={mapHref(d.business.address)} target="_blank" rel="noreferrer" className={cn("mt-4 block break-words text-lg underline underline-offset-4", ring)}>{d.business.address}</a>}
            {d.business.phone && <a href={`tel:${d.business.phone}`} className={cn("mt-1 block text-lg", ring)}>{d.business.phone}</a>}
            <Link href={bookHref(d)} className={cn("mt-8 inline-flex h-12 items-center rounded-[var(--radius-control)] bg-primary px-6 font-semibold text-primary-foreground", ring)}>Book a table</Link>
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
