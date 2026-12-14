import React from "react";
import Image from "next/image";
import { Clock } from "lucide-react";
import Reveal from "./Reveal";
import DishOrderLink from "./DishOrderLink";

export type Dish = {
  id: string;
  title: string;
  description: string;
  price: string;
  image?: string;
  preparationTime?: number;
  isAvailable?: boolean;
  categories?: { id: string; title: string }[];
};

const price = (p: string) => `$${Number(p).toFixed(2)}`;

/** One dish, presented like a magazine feature spread. */
export default function FeaturedDish({ dish, base }: { dish: Dish; base: string }) {
  return (
    <section className="py-24 sm:py-32">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 sm:px-8 lg:grid-cols-12">
        <Reveal className="relative lg:col-span-6">
          <div className="relative aspect-square overflow-hidden rounded-[2rem] bg-muted">
            {dish.image ? (
              <Image
                src={dish.image}
                alt={dish.title}
                fill
                sizes="(min-width: 1024px) 45vw, 90vw"
                className="object-cover transition-transform duration-1000 hover:scale-105"
              />
            ) : (
              <div className="flex h-full items-center justify-center font-display text-9xl italic text-foreground/15">
                {dish.title.charAt(0)}
              </div>
            )}
          </div>
          <span className="absolute -top-5 right-6 rotate-3 rounded-full bg-highlight px-5 py-2 text-xs font-bold uppercase tracking-[0.2em] text-white shadow-elevated">
            From the kitchen
          </span>
        </Reveal>

        <Reveal delay={120} className="lg:col-span-5 lg:col-start-8">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-highlight">
            {dish.categories?.[0]?.title ?? "Featured"}
          </p>
          <h2 className="mt-4 text-5xl font-semibold leading-[1] sm:text-6xl">{dish.title}</h2>
          {dish.description && (
            <p className="mt-6 text-lg leading-relaxed text-muted-foreground first-letter:float-left first-letter:mr-3 first-letter:font-display first-letter:text-7xl first-letter:leading-[0.8] first-letter:text-primary">
              {dish.description}
            </p>
          )}
          <div className="mt-8 flex flex-wrap items-center gap-6 border-t border-foreground/15 pt-8">
            <span className="font-display text-4xl font-semibold tabular-nums">{price(dish.price)}</span>
            {!!dish.preparationTime && (
              <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
                <Clock className="h-4 w-4" aria-hidden />
                {dish.preparationTime} min
              </span>
            )}
            <DishOrderLink base={base} dish={dish} className="ml-auto" />
          </div>
        </Reveal>
      </div>
    </section>
  );
}
