import Link from "next/link";
import DealBanner from "@restura/components/restaurant/storefront/DealBanner";
import ClubPopup from "@restura/components/restaurant/storefront/club/ClubPopup";
import { cn } from "@restura/lib/utils";
import type { HomeData } from "../types";
import { bookHref, dishHref, mapHref, menuOf, money, orderHref, Photo, Stars, todayText, topReviews, weekHours } from "../kit";
import { LiveBasket, TabbedMenu } from "../kit-client";

const ring = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background";
const plate = "rounded-[var(--radius-card)] border-2 border-foreground";

/** Ticket: a counter. The menu is a departures board; the order is a numbered ticket. */
export default function TicketHome({ data: d }: { data: HomeData }) {
  const order = orderHref(d);
  const menu = menuOf(d);
  const reviews = topReviews(d);
  let no = 0;
  const numbers = new Map(menu.flatMap((c) => c.menues).map((m) => [m.id, ++no]));

  return (
    <main className="pt-24">
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-12 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <h1 className="text-balance break-words text-5xl leading-[1] sm:text-7xl">{d.headline}</h1>
          {d.business.description && <p className="mt-5 max-w-md text-lg text-muted-foreground">{d.business.description}</p>}
          <DealBanner deals={d.deals.banner} bare className="mt-6" />
          <div className="mt-8 flex flex-wrap gap-3">
            {order && <Link href={order} className="inline-flex h-12 items-center rounded-[var(--radius-control)] bg-primary px-6 font-bold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background active:opacity-80">Start an order</Link>}
            <Link href={bookHref(d)} className={cn("inline-flex h-12 items-center rounded-[var(--radius-control)] border-2 border-foreground px-6 font-bold transition-colors hover:bg-foreground hover:text-background active:opacity-80", ring)}>Book a table</Link>
          </div>
          <p className="mt-6 text-sm text-muted-foreground">{todayText(d)}</p>
        </div>
        <div className="relative">
          <Photo src={d.heroImage} alt={d.heroImageAlt} priority className={cn("aspect-[4/3]", plate)} sizes="(min-width: 1024px) 34rem, 100vw" />
          {order && (
            <div className={cn("relative bg-card p-5 shadow-[6px_6px_0_hsl(var(--foreground))] sm:w-80", plate, d.heroImage ? "-mt-16 ml-auto mr-4 sm:-mt-24" : "")}>
              <div className="flex justify-between border-b-2 border-dashed border-foreground pb-3 font-extrabold">
                <span>Your ticket</span>
                <span>Pickup</span>
              </div>
              <LiveBasket
                orderHref={order}
                className="pt-3 text-sm"
                totalClass="border-t-2 border-dashed border-foreground pt-3 font-extrabold"
                buttonClass={cn("mt-4 inline-flex h-11 w-full items-center justify-center rounded-[var(--radius-control)] bg-primary font-bold text-primary-foreground", ring)}
                cta="Pay and collect"
                empty={<p className="py-3 text-sm text-muted-foreground">Empty for now. Pick something off the board.</p>}
              />
            </div>
          )}
        </div>
      </section>

      {d.invite && <ClubPopup businessId={d.recordId} restaurant={d.business.name || "our"} clubUrl={`${d.base}/club`} perks={d.clubPerks} deals={d.deals.banner} />}

      <section id="menu" className="dark scroll-mt-20 bg-background py-16 text-foreground">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <h2 className="text-4xl sm:text-5xl">On the board</h2>
          {menu.length === 0 ? (
            <p className="mt-6 text-muted-foreground">The board is being set up.</p>
          ) : (
            <div className="mt-6">
              <TabbedMenu
                tabs={menu.map((c) => ({ id: c.id, title: c.title }))}
                listClass="-mx-5 px-5 sm:mx-0 sm:px-0"
                tabClass="h-10 shrink-0 rounded-[var(--radius-control)] border-2 px-4 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                activeClass="border-primary bg-primary text-primary-foreground"
                idleClass="border-border text-muted-foreground hover:text-foreground"
              >
                {menu.map((c) => (
                  <div key={c.id} className="mt-6" role="table" aria-label={c.title}>
                    <div role="row" className="hidden grid-cols-[3.5rem_minmax(0,1fr)_6rem_5rem] gap-4 border-b-2 border-border pb-2 text-sm text-muted-foreground sm:grid">
                      <span role="columnheader">No.</span>
                      <span role="columnheader">Dish</span>
                      <span role="columnheader" className="text-right">Price</span>
                      <span role="columnheader" />
                    </div>
                    {c.menues.map((dish) => (
                      <div key={dish.id} role="row" className="grid grid-cols-[3rem_minmax(0,1fr)_auto] items-baseline gap-x-4 gap-y-2 border-b border-border py-4 sm:grid-cols-[3.5rem_minmax(0,1fr)_6rem_5rem]">
                        <span role="cell" className="tabular-nums text-muted-foreground">{String(numbers.get(dish.id)).padStart(3, "0")}</span>
                        <span role="cell" className="min-w-0">
                          <span className="block break-words font-bold">{dish.title}</span>
                          {dish.description && <span className="block text-sm text-muted-foreground">{dish.description}</span>}
                          {d.deals.dishBadges[dish.id] && <span className="block text-sm text-primary">{d.deals.dishBadges[dish.id]}</span>}
                        </span>
                        <span role="cell" className="text-right text-lg font-extrabold tabular-nums text-primary">{dish.isAvailable === false ? "Off" : money(dish.price)}</span>
                        <span role="cell" className="col-start-2 sm:col-start-auto sm:text-right">
                          {order && dish.isAvailable !== false && (
                            <Link href={dishHref(d, dish.id)} aria-label={`Add ${dish.title}`} className={cn("inline-flex h-10 items-center rounded-[var(--radius-control)] border-2 border-primary px-3 text-sm font-bold text-primary hover:bg-primary hover:text-primary-foreground", ring)}>Add</Link>
                          )}
                        </span>
                      </div>
                    ))}
                  </div>
                ))}
              </TabbedMenu>
            </div>
          )}
        </div>
      </section>

      {order && (
        <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
          <h2 className="text-4xl">Three steps</h2>
          <ol className="mt-8 grid gap-5 md:grid-cols-3">
            {["Pick dishes on the board.", "Pay online.", "Collect it at the counter when it’s ready."].map((t, i) => (
              <li key={t} className={cn("bg-card p-6", plate)}>
                <span className="text-5xl font-extrabold text-primary">{i + 1}</span>
                <p className="mt-3 font-bold">{t}</p>
              </li>
            ))}
          </ol>
        </section>
      )}

      {d.sections.has("reviews") && reviews.length > 0 && (
        <section id="reviews" className="mx-auto max-w-6xl scroll-mt-24 px-5 pb-16 sm:px-8">
          <h2 className="text-4xl">Regulars</h2>
          <ul className="mt-8 grid gap-5 md:grid-cols-3">
            {reviews.map((r) => (
              <li key={r.id} className={cn("bg-card p-6", plate)}>
                <Stars rating={r.rating} className="text-highlight" />
                <p className="mt-3 line-clamp-5">“{r.comment}”</p>
                <p className="mt-3 font-bold">{r.customerName}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {d.sections.has("gallery") && (
        <section className="mx-auto grid max-w-6xl grid-cols-2 gap-5 px-5 pb-16 sm:px-8 md:grid-cols-4">
          {d.gallery.slice(0, 4).map((g) => (
            <Photo key={g.src} src={g.src} alt={g.alt} className={cn("aspect-square", plate)} sizes="(min-width: 768px) 25vw, 50vw" />
          ))}
        </section>
      )}

      <section id="contact" className="scroll-mt-24 border-t-2 border-foreground">
        <div id="story" className="mx-auto grid max-w-6xl gap-10 px-5 py-16 sm:px-8 md:grid-cols-2">
          <div>
            <h2 className="text-4xl sm:text-5xl">Eat at the counter</h2>
            {d.sections.has("story") && d.business.description && <p className="mt-4 text-muted-foreground">{d.business.description}</p>}
            {d.business.address && <a href={mapHref(d.business.address)} target="_blank" rel="noreferrer" className={cn("mt-4 block break-words underline underline-offset-4", ring)}>{d.business.address}</a>}
            {d.business.phone && <a href={`tel:${d.business.phone}`} className={cn("mt-1 block", ring)}>{d.business.phone}</a>}
          </div>
          <dl className={cn("divide-y divide-border self-end bg-card", plate)}>
            {weekHours(d).map((h) => (
              <div key={h.day} className={cn("flex justify-between gap-4 px-4 py-2", h.today && "bg-primary font-bold text-primary-foreground")}>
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
