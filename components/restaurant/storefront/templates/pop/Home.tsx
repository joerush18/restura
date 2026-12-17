import Link from "next/link";
import { Plus } from "lucide-react";
import DealBanner from "@restura/components/restaurant/storefront/DealBanner";
import ClubPopup from "@restura/components/restaurant/storefront/club/ClubPopup";
import { cn } from "@restura/lib/utils";
import type { HomeData } from "../types";
import { bookHref, dishHref, mapHref, menuOf, money, orderHref, Photo, popularOf, Stars, topReviews, weekHours } from "../kit";

const ring = "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-background";
/** A die-cut sticker: white border, hard ink shadow. */
const sticker = "border-[5px] border-card shadow-[6px_6px_0_hsl(var(--foreground))]";

/** Pop: stickers on a bubblegum wall. The best seller is the hero, priced big. */
export default function PopHome({ data: d }: { data: HomeData }) {
  const order = orderHref(d);
  const menu = menuOf(d);
  const reviews = topReviews(d);
  const best = popularOf(d, 4);
  const star = best[0] ?? d.featured;
  const tiles = ["bg-primary text-primary-foreground", "bg-foreground text-background", "bg-card", "bg-secondary"];

  return (
    <main className="overflow-x-clip pt-24">
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-12 sm:px-8 lg:grid-cols-2">
        {star?.image && (
          <div className="relative mx-auto w-full max-w-md -rotate-3 lg:order-2">
            <Photo src={star.image} alt={star.title} priority className={cn("aspect-square rounded-[2rem]", sticker)} sizes="(min-width: 1024px) 28rem, 100vw" />
            <span className="absolute -right-3 -top-4 rotate-6 rounded-full bg-highlight px-5 py-3 text-2xl tabular-nums text-background shadow-[4px_4px_0_hsl(var(--foreground))]" style={{ fontFamily: "var(--font-display)" }}>{money(star.price)}</span>
          </div>
        )}
        <div className="min-w-0">
          <h1 className="text-balance break-words text-6xl leading-[0.95] sm:text-7xl">{d.headline}</h1>
          {d.business.description && <p className="mt-5 max-w-md text-xl">{d.business.description}</p>}
          <DealBanner deals={d.deals.banner} bare className="mt-6" />
          <div className="mt-8 flex flex-wrap gap-4">
            {order && <Link href={order} className="inline-flex h-14 items-center rounded-full bg-primary px-8 text-lg font-extrabold text-primary-foreground shadow-[4px_4px_0_hsl(var(--foreground))] transition-transform focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-background active:translate-x-1 active:translate-y-1 active:shadow-none motion-reduce:transition-none">Build an order</Link>}
            <Link href={bookHref(d)} className={cn("inline-flex h-14 items-center rounded-full bg-card px-8 text-lg font-extrabold shadow-[4px_4px_0_hsl(var(--foreground))] transition-transform active:translate-x-1 active:translate-y-1 active:shadow-none motion-reduce:transition-none", ring)}>Book a table</Link>
          </div>
        </div>
      </section>

      {d.invite && <ClubPopup businessId={d.recordId} restaurant={d.business.name || "our"} clubUrl={`${d.base}/club`} perks={d.clubPerks} deals={d.deals.banner} />}

      {best.length > 0 && (
        <section className="mx-auto max-w-6xl px-5 py-12 sm:px-8">
          <h2 className="text-5xl">The favourites</h2>
          <ul className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {best.map((dish, i) => (
              <li key={dish.id} className={cn("rounded-[2rem] p-6", tiles[i % tiles.length], sticker, i === 0 && "sm:col-span-2 sm:row-span-2", i % 2 ? "rotate-1" : "-rotate-1")}>
                <p className={cn("tabular-nums leading-none", i === 0 ? "text-7xl sm:text-9xl" : "text-4xl")} style={{ fontFamily: "var(--font-display)" }}>{money(dish.price)}</p>
                <p className={cn("mt-4 break-words font-extrabold", i === 0 ? "text-3xl" : "text-xl")}>{dish.title}</p>
                {dish.description && <p className="mt-1 opacity-80">{dish.description}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section id="menu" className="mx-auto max-w-4xl scroll-mt-24 px-5 py-16 sm:px-8">
        <h2 className="text-5xl">Everything</h2>
        {menu.length === 0 && <p className="mt-6 text-lg">The menu’s nearly ready.</p>}
        {menu.map((c) => (
          <div key={c.id} className="mt-10">
            <h3 className="inline-block -rotate-1 rounded-full bg-foreground px-5 py-1.5 text-xl text-background">{c.title}</h3>
            <ul className="mt-4">
              {c.menues.map((dish) => (
                <li key={dish.id} className="flex items-center gap-4 border-b-2 border-dashed border-foreground/25 py-4">
                  <div className="min-w-0 flex-1">
                    <p className="break-words text-xl font-extrabold">{dish.title}</p>
                    {dish.description && <p className="text-muted-foreground">{dish.description}</p>}
                    {d.deals.dishBadges[dish.id] && <p className="text-sm font-bold text-primary">{d.deals.dishBadges[dish.id]}</p>}
                  </div>
                  <span className="text-xl font-extrabold tabular-nums">{money(dish.price)}</span>
                  {dish.isAvailable === false ? (
                    <span className="w-12 text-sm font-bold text-muted-foreground">Gone</span>
                  ) : order ? (
                    <Link href={dishHref(d, dish.id)} aria-label={`Order ${dish.title}`} className={cn("grid h-12 w-12 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground shadow-[3px_3px_0_hsl(var(--foreground))] transition-transform active:translate-x-0.5 active:translate-y-0.5 active:shadow-none motion-reduce:transition-none", ring)}>
                      <Plus className="h-6 w-6" aria-hidden />
                    </Link>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      {order && (
        <section className="mx-auto max-w-6xl px-5 py-12 sm:px-8">
          <h2 className="text-5xl">Three steps</h2>
          <ol className="mt-8 grid gap-6 md:grid-cols-3">
            {["Pick your dishes online.", "Pay online in a minute.", "Collect it hot at the counter."].map((t, i) => (
              <li key={t} className={cn("rounded-[2rem] bg-card p-6", sticker, ["-rotate-2", "rotate-1", "-rotate-1"][i])}>
                <span className="text-6xl text-primary" style={{ fontFamily: "var(--font-display)" }}>{i + 1}</span>
                <p className="mt-2 text-xl font-extrabold">{t}</p>
              </li>
            ))}
          </ol>
        </section>
      )}

      {d.sections.has("reviews") && reviews.length > 0 && (
        <section id="reviews" className="mx-auto max-w-6xl scroll-mt-24 px-5 py-12 sm:px-8">
          <h2 className="text-5xl">Fan mail</h2>
          <ul className="mt-8 grid gap-6 md:grid-cols-3">
            {reviews.map((r, i) => (
              <li key={r.id} className={cn("rounded-[2rem] bg-card p-6", sticker, i % 2 ? "rotate-1" : "-rotate-1")}>
                <Stars rating={r.rating} className="text-xl text-primary" />
                <p className="mt-3 line-clamp-5 text-lg">“{r.comment}”</p>
                <p className="mt-3 font-extrabold">{r.customerName}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {d.sections.has("gallery") && (
        <section className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-5 py-12 sm:px-8 md:grid-cols-4">
          {d.gallery.slice(0, 4).map((g, i) => (
            <Photo key={g.src} src={g.src} alt={g.alt} className={cn("aspect-square rounded-[2rem]", sticker, i % 2 ? "rotate-2" : "-rotate-2")} sizes="(min-width: 768px) 25vw, 50vw" />
          ))}
        </section>
      )}

      <section id="contact" className="mx-auto max-w-6xl scroll-mt-24 px-5 pb-20 pt-12 sm:px-8">
        <div id="story" className="dark grid gap-10 rounded-[2.5rem] bg-background p-8 text-foreground sm:p-12 md:grid-cols-2">
          <div>
            <h2 className="text-5xl">Come say hi</h2>
            {d.sections.has("story") && d.business.description && <p className="mt-4 text-lg text-muted-foreground">{d.business.description}</p>}
            {d.business.address && <a href={mapHref(d.business.address)} target="_blank" rel="noreferrer" className={cn("mt-4 block break-words text-xl font-bold underline underline-offset-4", ring)}>{d.business.address}</a>}
            <Link href={bookHref(d)} className={cn("mt-8 inline-flex h-14 items-center rounded-full bg-primary px-8 text-lg font-extrabold text-primary-foreground", ring)}>Book a table</Link>
          </div>
          <dl className="grid grid-cols-[auto_1fr] gap-x-8 gap-y-2 self-end text-lg">
            {weekHours(d).map((h) => (
              <div key={h.day} className={cn("contents", h.today && "font-extrabold text-primary")}>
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
