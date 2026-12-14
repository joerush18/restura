import React from "react";
import Image from "next/image";
import Reveal from "./Reveal";
import SectionHeading from "./SectionHeading";
import DishOrderLink from "./DishOrderLink";
import type { Dish } from "./FeaturedDish";

type Favourite = Dish & { orderCount: number };

const price = (p: string) => `$${Number(p).toFixed(2)}`;

/** Most-ordered dishes, numbered like a ranked feature. First one runs large. */
export default function HouseFavourites({ dishes, base }: { dishes: Favourite[]; base: string }) {
  if (dishes.length === 0) return null;
  // The oversized lead card only works with enough dishes to fill around it.
  const lead = dishes.length >= 3;
  return (
    <section className="bg-card py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <SectionHeading
          index="01"
          eyebrow="Most ordered"
          title="House"
          accent="favourites."
          description="Ranked by what our guests actually order, again and again."
        />

        <ol className={`mt-16 grid gap-6 md:grid-cols-2 ${lead ? "lg:grid-cols-3" : ""}`}>
          {dishes.slice(0, 5).map((dish, i) => (
            <Reveal
              as="li"
              key={dish.id}
              delay={i * 80}
              className={lead && i === 0 ? "md:col-span-2 lg:row-span-2" : ""}
            >
              <article className="group flex h-full flex-col overflow-hidden rounded-[1.75rem] border border-foreground/10 bg-background">
                <div className={`relative overflow-hidden bg-muted ${lead && i === 0 ? "aspect-[16/11]" : "aspect-[4/3]"}`}>
                  {dish.image ? (
                    <Image
                      src={dish.image}
                      alt={dish.title}
                      fill
                      sizes={i === 0 ? "(min-width: 1024px) 60vw, 100vw" : "(min-width: 1024px) 30vw, 100vw"}
                      className="object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  ) : null}
                  <span className="absolute left-5 top-4 font-display text-6xl font-semibold italic text-white drop-shadow-[0_2px_12px_rgb(0_0_0/0.45)]">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <div className="flex items-start justify-between gap-4">
                    <h3 className={`font-semibold leading-tight ${lead && i === 0 ? "text-3xl sm:text-4xl" : "text-2xl sm:text-3xl"}`}>
                      {dish.title}
                    </h3>
                    <span className="font-display text-2xl font-semibold tabular-nums">{price(dish.price)}</span>
                  </div>
                  {dish.description && (
                    <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                      {dish.description}
                    </p>
                  )}
                  <div className="mt-auto flex items-center justify-between pt-6">
                    <span className="text-xs font-semibold uppercase tracking-[0.2em] text-highlight">
                      Ordered {dish.orderCount}×
                    </span>
                    <DishOrderLink base={base} dish={dish} variant={lead && i > 0 ? "compact" : "pill"} />
                  </div>
                </div>
              </article>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}
