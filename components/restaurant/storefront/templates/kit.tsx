import Image from "next/image";
import { DAYS } from "@restura/lib/hours/week";
import { cn } from "@restura/lib/utils";
import type { HomeData } from "./types";

/** Shared pieces for the template home pages. Server components; colours and fonts come only from tokens. */

export type Category = HomeData["categories"][number];
export type MenuDish = Category["menues"][number];

export const money = (p: string | number) => `$${Number(p).toFixed(2)}`;

/** Categories that have dishes. */
export const menuOf = (d: HomeData) => d.categories.filter((c) => c.menues.length > 0);

/** The week in order, each day "11:00 – 21:30" or "Closed". */
export function weekHours(d: HomeData): { day: string; text: string; today: boolean }[] {
  const today = new Date().toLocaleDateString("en-US", { weekday: "long" });
  return DAYS.map((day) => {
    const h = d.business.availabilities.find((a) => a.isActive && a.day.toLowerCase() === day.toLowerCase());
    return { day, text: h ? `${h.start} – ${h.end}` : "Closed", today: day === today };
  });
}

export const todayText = (d: HomeData) =>
  d.todayHours ? `Open today ${d.todayHours.start} – ${d.todayHours.end}` : "Closed today";

export const orderHref = (d: HomeData) => (d.ordering ? `${d.base}/order` : null);
export const bookHref = (d: HomeData) => `${d.base}/reserve`;
export const dishHref = (d: HomeData, id: string) => `${d.base}/order#dish-${id}`;
export const mapHref = (address: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;

/** A photo that fills its box. Renders nothing without a source, so layouts collapse instead of showing an empty box. */
export function Photo({ src, alt, className, sizes = "(min-width: 1024px) 50vw, 100vw", priority }: {
  src?: string | null;
  alt: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
}) {
  if (!src) return null;
  return (
    <div className={cn("relative overflow-hidden bg-muted", className)}>
      <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className="object-cover" />
    </div>
  );
}

export function Stars({ rating, className }: { rating: number; className?: string }) {
  const n = Math.round(rating);
  return (
    <span className={className} role="img" aria-label={`${rating.toFixed(1)} out of 5`}>
      {"★".repeat(n)}
      <span className="opacity-30">{"★".repeat(5 - n)}</span>
    </span>
  );
}

/** The newest three reviews with a comment worth showing. */
export const topReviews = (d: HomeData) => d.reviews.filter((r) => r.comment.trim().length > 0).slice(0, 3);

/** Most-ordered dishes as full menu dishes (with photos and options), when the favourites section is on. */
export const popularOf = (d: HomeData, n = 6): MenuDish[] =>
  d.sections.has("favourites")
    ? d.favourites.map((f) => d.allDishes.find((a) => a.id === f.id)).filter((x): x is MenuDish => !!x).slice(0, n)
    : [];
