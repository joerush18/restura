import Link from "next/link";
import DealBanner from "@restura/components/restaurant/storefront/DealBanner";
import ClubPopup from "@restura/components/restaurant/storefront/club/ClubPopup";
import { cn } from "@restura/lib/utils";
import type { HomeData } from "../types";
import { bookHref, dishHref, mapHref, menuOf, money, orderHref, Photo, Stars, topReviews, weekHours } from "../kit";

const ring = "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-background";
const slab = "border-[3px] border-foreground shadow-[6px_6px_0_hsl(var(--foreground))]";
const press = "transition-transform active:translate-x-[3px] active:translate-y-[3px] active:shadow-[3px_3px_0_hsl(var(--foreground))] motion-reduce:transition-none";

/** Street: a poster. Yellow and black, chunky borders, hard shadows, a numbered menu. */
export default function StreetHome({ data: d }: { data: HomeData }) {
  const order = orderHref(d);
  const menu = menuOf(d);
  const reviews = topReviews(d);
  let n = 0;

  return (
    <main className="overflow-x-clip pt-24">
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-12 sm:px-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <p className="inline-block -rotate-3 border-[3px] border-foreground bg-highlight px-4 py-1.5 font-bold text-background">{d.todayHours ? `Open today till ${d.todayHours.end}` : "Closed today"}</p>
          <h1 className="mt-6 text-balance break-words text-6xl leading-[0.92] sm:text-8xl">{d.headline}</h1>
          {d.business.description && <p className="mt-6 max-w-md text-lg font-medium">{d.business.description}</p>}
          <DealBanner deals={d.deals.banner} bare className="mt-6" />
          <div className="mt-8 flex flex-wrap gap-4">
            {order && <Link href={order} className={cn("inline-flex h-14 items-center bg-foreground px-7 text-lg font-extrabold text-background", slab, press, ring)}>Order pickup</Link>}
            <Link href="#menu" className="inline-flex h-14 items-center border-[3px] border-foreground bg-card px-7 text-lg font-extrabold shadow-[6px_6px_0_hsl(var(--foreground))] transition-transform focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-background active:translate-x-[3px] active:translate-y-[3px] motion-reduce:transition-none">See the menu</Link>
          </div>
        </div>
        <Photo src={d.heroImage} alt={d.heroImageAlt} priority className={cn("aspect-[4/5] rotate-2 border-[3px] border-foreground shadow-[12px_12px_0_hsl(var(--foreground))]")} sizes="(min-width: 1024px) 32rem, 100vw" />
      </section>

      {menu.length > 1 && (
        <div className="-mx-4 -rotate-1 overflow-hidden bg-foreground py-3 text-background" aria-hidden>
          <p className="whitespace-nowrap text-3xl" style={{ fontFamily: "var(--font-display)" }}>
            {Array.from({ length: 4 }, () => menu.map((c) => c.title).join(" ★ ")).join(" ★ ")}
          </p>
        </div>
      )}

      {d.invite && <ClubPopup businessId={d.recordId} restaurant={d.business.name || "our"} clubUrl={`${d.base}/club`} perks={d.clubPerks} deals={d.deals.banner} />}

      <section id="menu" className="mx-auto max-w-6xl scroll-mt-24 px-5 py-20 sm:px-8">
        <h2 className="text-5xl sm:text-6xl">The menu</h2>
        {menu.length === 0 && <p className="mt-6 text-lg font-medium">The menu’s coming. Check back soon.</p>}
        {menu.map((c) => (
          <div key={c.id} className="mt-12">
            <h3 className="text-3xl">{c.title}</h3>
            <ul className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
              {c.menues.map((dish) => {
                n += 1;
                const body = (
                  <>
                    <span className="text-4xl tabular-nums" style={{ fontFamily: "var(--font-display)" }}>{String(n).padStart(2, "0")}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block break-words text-xl font-extrabold">{dish.title}</span>
                      {dish.description && <span className="mt-1 block text-[15px] font-medium opacity-80">{dish.description}</span>}
                      {d.deals.dishBadges[dish.id] && <span className="mt-1 block text-sm font-bold text-highlight">{d.deals.dishBadges[dish.id]}</span>}
                    </span>
                    <span className="shrink-0 border-[3px] border-foreground bg-background px-3 py-1 text-lg font-extrabold tabular-nums">
                      {dish.isAvailable === false ? "Gone" : money(dish.price)}
                    </span>
                  </>
                );
                return (
                  <li key={dish.id}>
                    {order && dish.isAvailable !== false ? (
                      <Link href={dishHref(d, dish.id)} aria-label={`Order ${dish.title}`} className={cn("flex items-start gap-4 bg-card p-5", slab, press, ring)}>{body}</Link>
                    ) : (
                      <div className={cn("flex items-start gap-4 bg-card p-5", slab)}>{body}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </section>

      {d.sections.has("gallery") && (
        <section className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-5 pb-20 sm:px-8 md:grid-cols-4">
          {d.gallery.slice(0, 4).map((g, i) => (
            <Photo key={g.src} src={g.src} alt={g.alt} className={cn("aspect-square", slab, i % 2 ? "rotate-1" : "-rotate-1")} sizes="(min-width: 768px) 25vw, 50vw" />
          ))}
        </section>
      )}

      {d.sections.has("reviews") && reviews.length > 0 && (
        <section id="reviews" className="mx-auto max-w-6xl scroll-mt-24 px-5 pb-20 sm:px-8">
          <h2 className="text-5xl">Word on the street</h2>
          <ul className="mt-8 grid gap-6 md:grid-cols-3">
            {reviews.map((r) => (
              <li key={r.id} className={cn("bg-card p-6", slab)}>
                <Stars rating={r.rating} className="text-xl" />
                <p className="mt-3 line-clamp-5 text-lg font-medium">“{r.comment}”</p>
                <p className="mt-4 font-extrabold">{r.customerName}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section id="contact" className="dark scroll-mt-24 bg-background text-foreground">
        <div id="story" className="mx-auto grid max-w-6xl gap-10 px-5 py-16 sm:px-8 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
          <div className="min-w-0">
            <h2 className="text-5xl sm:text-6xl">Find us</h2>
            {d.sections.has("story") && d.business.description && <p className="mt-4 max-w-xl text-lg">{d.business.description}</p>}
            {d.business.address && <a href={mapHref(d.business.address)} target="_blank" rel="noreferrer" className={cn("mt-4 block break-words text-xl font-bold underline underline-offset-4", ring)}>{d.business.address}</a>}
            {d.business.phone && <a href={`tel:${d.business.phone}`} className={cn("mt-1 block text-xl font-bold", ring)}>{d.business.phone}</a>}
            <dl className="mt-6 grid max-w-sm grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-muted-foreground">
              {weekHours(d).map((h) => (
                <div key={h.day} className={cn("contents", h.today && "font-bold text-foreground")}>
                  <dt>{h.day}</dt>
                  <dd className="tabular-nums">{h.text}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="flex flex-wrap gap-4">
            {order && <Link href={order} className={cn("inline-flex h-14 items-center border-[3px] border-primary bg-primary px-7 text-lg font-extrabold text-primary-foreground", ring)}>Order now</Link>}
            <Link href={bookHref(d)} className={cn("inline-flex h-14 items-center border-[3px] border-foreground px-7 text-lg font-extrabold", ring)}>Book a table</Link>
          </div>
        </div>
      </section>
    </main>
  );
}
