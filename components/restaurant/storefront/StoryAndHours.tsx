import React from "react";
import { Mail, MapPin, Phone } from "lucide-react";
import Reveal from "./Reveal";
import SectionHeading from "./SectionHeading";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

type Hours = { day: string; start: string; end: string; isActive?: boolean };

/** Dark "night" band: the restaurant's story as a pull quote, plus the week's hours. */
export default function StoryAndHours({
  business,
  hours,
}: {
  business: { name: string | null; description: string | null; address: string | null; phone: string; email: string };
  hours: Hours[];
}) {
  const today = new Date().toLocaleDateString("en-US", { weekday: "long" });
  const byDay = new Map(
    hours.filter((h) => h.isActive !== false).map((h) => [h.day.toLowerCase(), h]),
  );

  return (
    <section id="story" className="relative scroll-mt-20 overflow-hidden bg-night py-24 text-night-foreground sm:py-32">
      <div
        className="pointer-events-none absolute -right-40 -top-40 h-[32rem] w-[32rem] rounded-full border border-night-foreground/10"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -right-20 -top-20 h-[32rem] w-[32rem] rounded-full border border-night-foreground/10"
        aria-hidden
      />

      <div className="relative mx-auto grid max-w-7xl gap-16 px-5 sm:px-8 lg:grid-cols-12">
        <Reveal className="lg:col-span-7">
          <SectionHeading index="04" eyebrow="Our story" title="Cooked with" accent="care." tone="night" />
          {business.description ? (
            <blockquote className="mt-10 border-l-2 border-night-accent pl-6 font-display text-2xl italic leading-snug text-night-foreground/90 sm:text-3xl">
              “{business.description}”
            </blockquote>
          ) : null}

          <ul className="mt-12 space-y-4 text-night-muted">
            {business.address && (
              <li className="flex items-start gap-4">
                <MapPin className="mt-1 h-5 w-5 shrink-0 text-night-highlight" aria-hidden />
                <span>{business.address}</span>
              </li>
            )}
            {business.phone && (
              <li className="flex items-center gap-4">
                <Phone className="h-5 w-5 shrink-0 text-night-highlight" aria-hidden />
                <a href={`tel:${business.phone}`} className="underline-offset-4 hover:text-night-foreground hover:underline">
                  {business.phone}
                </a>
              </li>
            )}
            {business.email && (
              <li className="flex items-center gap-4">
                <Mail className="h-5 w-5 shrink-0 text-night-highlight" aria-hidden />
                <a href={`mailto:${business.email}`} className="underline-offset-4 hover:text-night-foreground hover:underline">
                  {business.email}
                </a>
              </li>
            )}
          </ul>
        </Reveal>

        <Reveal delay={120} className="lg:col-span-5">
          <div className="relative rounded-[2rem] border border-night-foreground/15 bg-night p-8 sm:p-10">
            <h3 className="text-3xl font-semibold">
              Opening <em className="font-normal italic text-night-accent">hours</em>
            </h3>
            {byDay.size === 0 ? (
              <p className="mt-8 text-night-muted">Hours haven&apos;t been published yet. Call ahead to check.</p>
            ) : (
            <dl className="mt-8 divide-y divide-night-foreground/10">
              {DAYS.map((day) => {
                const h = byDay.get(day.toLowerCase());
                const isToday = day === today;
                return (
                  <div
                    key={day}
                    className={`flex items-center justify-between py-3.5 ${isToday ? "text-night-foreground" : "text-night-muted"}`}
                  >
                    <dt className="flex items-center gap-3">
                      {isToday && <span className="h-1.5 w-1.5 rounded-full bg-night-accent" aria-hidden />}
                      <span className={isToday ? "font-semibold" : ""}>{day}</span>
                      {isToday && <span className="sr-only">(today)</span>}
                    </dt>
                    <dd className="tabular-nums">{h ? `${h.start} – ${h.end}` : "Closed"}</dd>
                  </div>
                );
              })}
            </dl>
            )}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
