import Link from "next/link";
import DealBanner from "@restura/components/restaurant/storefront/DealBanner";
import ClubPopup from "@restura/components/restaurant/storefront/club/ClubPopup";
import { cn } from "@restura/lib/utils";
import type { HomeData } from "../types";
import { bookHref, dishHref, mapHref, menuOf, money, orderHref, Photo, popularOf, Stars, topReviews, weekHours } from "../kit";

const ring = "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary focus-visible:ring-offset-4 focus-visible:ring-offset-background";

/** Maison: candlelit and quiet. A full-bleed room, booking first, the menu set centred like tonight's card. */
export default function MaisonHome({ data: d }: { data: HomeData }) {
  const order = orderHref(d);
  const menu = menuOf(d);
  const reviews = topReviews(d);
  const signature = popularOf(d, 1)[0];

  return (
    <main>
      <section className="relative isolate flex min-h-[44rem] items-center justify-center overflow-hidden px-6 pb-24 pt-36 text-center">
        <Photo src={d.heroImage} alt={d.heroImageAlt} priority sizes="100vw" className="absolute inset-0 -z-20" />
        <div className="absolute inset-0 -z-10 bg-background/70" aria-hidden />
        <div className="mx-auto max-w-3xl">
          <h1 className="text-balance break-words text-6xl leading-[0.95] sm:text-8xl">{d.headline}</h1>
          {d.business.description && <p className="mx-auto mt-7 max-w-xl text-lg leading-relaxed text-foreground/80">{d.business.description}</p>}
          <DealBanner deals={d.deals.banner} bare className="mx-auto mt-6 justify-center" />
          <div className="mt-10 flex flex-wrap justify-center gap-4 text-sm">
            <Link href={bookHref(d)} className="inline-flex h-12 items-center rounded-[var(--radius-control)] bg-primary px-8 font-medium text-primary-foreground transition-colors hover:bg-primary/85 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary focus-visible:ring-offset-4 focus-visible:ring-offset-background active:opacity-80">Reserve a table</Link>
            <Link href="#menu" className={cn("inline-flex h-12 items-center rounded-[var(--radius-control)] border border-foreground/60 px-8 transition-colors hover:border-foreground active:opacity-80", ring)}>View the menu</Link>
          </div>
          <p className="mt-8 text-sm text-muted-foreground">{d.todayHours ? `Tonight from ${d.todayHours.start} until ${d.todayHours.end}` : "Closed today"}</p>
        </div>
      </section>

      {d.invite && <ClubPopup businessId={d.recordId} restaurant={d.business.name || "our"} clubUrl={`${d.base}/club`} perks={d.clubPerks} deals={d.deals.banner} />}

      <section id="menu" className="mx-auto max-w-3xl scroll-mt-24 px-6 py-28 text-center">
        <h2 className="text-5xl sm:text-6xl">The menu</h2>
        {menu.length === 0 && <p className="mt-8 text-muted-foreground">Tonight’s menu is being written.</p>}
        {menu.map((c) => (
          <div key={c.id} className="mt-16">
            <h3 className="text-3xl text-primary">{c.title}</h3>
            <ul className="mt-8 space-y-8">
              {c.menues.map((dish) => (
                <li key={dish.id}>
                  <p className="break-words text-2xl" style={{ fontFamily: "var(--font-display)" }}>
                    {dish.title}
                    {dish.isAvailable === false && <span className="ml-3 text-base text-muted-foreground" style={{ fontFamily: "var(--font-sans)" }}>sold out tonight</span>}
                  </p>
                  {dish.description && <p className="mx-auto mt-1 max-w-md text-muted-foreground">{dish.description}</p>}
                  <p className="mt-2 tabular-nums text-primary">
                    {money(dish.price)}
                    {d.deals.dishBadges[dish.id] && <span className="ml-3 text-sm">{d.deals.dishBadges[dish.id]}</span>}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        ))}
        {order && menu.length > 0 && (
          <Link href={order} className={cn("mt-16 inline-block text-sm underline decoration-primary underline-offset-8 hover:text-primary", ring)}>Order to take home</Link>
        )}
      </section>

      {signature?.image && (
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-6 pb-28 md:grid-cols-2">
          <Photo src={signature.image} alt={signature.title} className="aspect-[4/5]" sizes="(min-width: 768px) 36rem, 100vw" />
          <div>
            <h2 className="text-5xl">What guests order most</h2>
            <p className="mt-6 text-3xl" style={{ fontFamily: "var(--font-display)" }}>{signature.title}</p>
            {signature.description && <p className="mt-3 text-lg text-muted-foreground">{signature.description}</p>}
            <p className="mt-4 tabular-nums text-primary">{money(signature.price)}</p>
            {order && signature.isAvailable !== false && (
              <Link href={dishHref(d, signature.id)} className={cn("mt-8 inline-flex h-12 items-center rounded-[var(--radius-control)] border border-primary px-8 text-sm text-primary transition-colors hover:bg-primary hover:text-primary-foreground", ring)}>Order this dish</Link>
            )}
          </div>
        </section>
      )}

      {d.sections.has("story") && d.business.description && (
        <section id="story" className="dark bg-background py-28 text-center text-foreground">
          <div className="mx-auto max-w-2xl px-6">
            <h2 className="text-5xl">The room</h2>
            <p className="mt-8 text-xl leading-relaxed text-foreground/85">{d.business.description}</p>
          </div>
        </section>
      )}

      {d.sections.has("gallery") && (
        <section className="mx-auto grid max-w-6xl grid-cols-3 gap-3 px-6 py-20">
          {d.gallery.slice(0, 3).map((g) => (
            <Photo key={g.src} src={g.src} alt={g.alt} className="aspect-[3/4]" sizes="33vw" />
          ))}
        </section>
      )}

      {d.sections.has("reviews") && reviews.length > 0 && (
        <section id="reviews" className="mx-auto max-w-3xl scroll-mt-24 px-6 py-28 text-center">
          <h2 className="text-5xl">Kind words</h2>
          <ul className="mt-14 space-y-14">
            {reviews.map((r) => (
              <li key={r.id}>
                <blockquote className="text-2xl leading-snug" style={{ fontFamily: "var(--font-display)" }}>“{r.comment}”</blockquote>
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
        <div className="mx-auto grid max-w-5xl gap-14 px-6 py-24 md:grid-cols-2">
          <div>
            <h2 className="text-5xl">Join us</h2>
            {d.business.address && (
              <a href={mapHref(d.business.address)} target="_blank" rel="noreferrer" className={cn("mt-6 block break-words text-lg hover:text-primary", ring)}>{d.business.address}</a>
            )}
            {d.business.phone && <a href={`tel:${d.business.phone}`} className={cn("mt-2 block text-lg hover:text-primary", ring)}>{d.business.phone}</a>}
            <Link href={bookHref(d)} className={cn("mt-8 inline-flex h-12 items-center rounded-[var(--radius-control)] bg-primary px-8 text-sm font-medium text-primary-foreground hover:bg-primary/85", ring)}>Reserve a table</Link>
          </div>
          <dl className="grid grid-cols-[auto_1fr] gap-x-8 gap-y-2 self-end">
            {weekHours(d).map((h) => (
              <div key={h.day} className="contents">
                <dt className={h.today ? "text-primary" : "text-muted-foreground"}>{h.day}</dt>
                <dd className="tabular-nums">{h.text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </main>
  );
}
