"use client";

import React, { useEffect, useId, useMemo, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { cn } from "@restura/lib/utils";
import Busy from "@restura/components/custom/Busy";

type Hours = { day: string; start: string; end: string; isActive: boolean };

interface ReservationDeskProps {
  /** From the guest assistant's "Book a table" button: ?date=YYYY-MM-DD&guests=N. */
  initialDate?: string;
  initialGuests?: number;
  business: {
    id: string;
    name: string | null;
    phone?: string | null;
    availabilities?: Hours[];
  };
}

const MAX_PARTY = 12;
const LEAD_MINUTES = 120; // bookings need to be at least 2 hours ahead
const DEFAULT_HOURS = { start: "11:00", end: "22:00" };
const STAYS = [1, 2, 3];

const toMin = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + (m || 0);
};
const toTime = (min: number) =>
  `${String(Math.floor(min / 60) % 24).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
const isoDate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

type Day = { iso: string; date: Date; weekday: string; slots: string[]; closed: boolean };

/** Builds the next 14 days with the half-hour slots each one can take. */
function buildDays(now: Date, hours: Hours[], stay: number): Day[] {
  const active = hours.filter((h) => h.isActive);
  return Array.from({ length: 14 }, (_, i) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    const weekday = date.toLocaleDateString("en-US", { weekday: "long" });
    const h = active.length
      ? active.find((a) => a.day.toLowerCase() === weekday.toLowerCase())
      : DEFAULT_HOURS;
    if (!h) return { iso: isoDate(date), date, weekday, slots: [], closed: true };

    const open = toMin(h.start);
    let close = toMin(h.end);
    if (close <= open) close += 24 * 60; // closes after midnight
    const earliest = i === 0 ? now.getHours() * 60 + now.getMinutes() + LEAD_MINUTES : 0;
    const slots: string[] = [];
    for (let t = Math.ceil(open / 30) * 30; t + stay * 60 <= close; t += 30) {
      if (t >= earliest) slots.push(toTime(t));
    }
    return { iso: isoDate(date), date, weekday, slots, closed: false };
  });
}

const fmt = (d: Date, opts: Intl.DateTimeFormatOptions) => d.toLocaleDateString("en-US", opts);

function Step({ n, label, children }: { n: string; label: string; children: React.ReactNode }) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id} className="grid gap-5 border-t border-foreground/10 py-8 sm:grid-cols-[9rem_1fr] sm:gap-8">
      <p className="flex items-baseline gap-3 sm:block">
        <span className="font-display text-sm italic text-primary" aria-hidden>
          {n}
        </span>
        <span id={id} className="text-xs font-semibold uppercase tracking-[0.25em] text-muted-foreground sm:mt-2 sm:block">
          {label}
        </span>
      </p>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

const chip =
  "transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed";
const chipOn = "border-foreground bg-foreground text-background";
const chipOff = "border-foreground/15 hover:border-foreground/60";

// Two half-tickets, each with semicircles cut from the corners that meet at the perforation.
const notch = (edge: "top" | "bottom"): React.CSSProperties => {
  const y = edge === "bottom" ? "100%" : "0";
  const m = `radial-gradient(circle at 0 ${y}, transparent 15px, #000 16px) left / 51% 100% no-repeat, radial-gradient(circle at 100% ${y}, transparent 15px, #000 16px) right / 51% 100% no-repeat`;
  return { WebkitMask: m, mask: m };
};

const underline =
  "h-12 w-full rounded-none border-0 border-b border-foreground/20 bg-transparent px-0 text-lg placeholder:text-foreground/30 focus:border-foreground focus:outline-none focus-visible:ring-0";

export default function ReservationDesk({ business, initialDate, initialGuests }: ReservationDeskProps) {
  const hours = useMemo(() => business.availabilities ?? [], [business.availabilities]);
  const [now, setNow] = useState<Date | null>(null); // client-only: "today" depends on the visitor's clock
  useEffect(() => setNow(new Date()), []);

  const [guests, setGuests] = useState(() => Math.min(MAX_PARTY, Math.max(1, initialGuests || 2)));
  const [stay, setStay] = useState(2);
  // A day that isn't open (or is out of range) simply isn't found below, so the guest picks again.
  const [dayIso, setDayIso] = useState(initialDate ?? "");
  const [time, setTime] = useState("");
  const [form, setForm] = useState({ name: "", email: "", phone: "", notes: "" });
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  const [bookingNumber, setBookingNumber] = useState<string | null>(null);

  const days = useMemo(() => (now ? buildDays(now, hours, stay) : []), [now, hours, stay]);
  const day = days.find((d) => d.iso === dayIso);

  // Changing the stay can push a chosen slot past closing time.
  useEffect(() => {
    if (time && day && !day.slots.includes(time)) setTime("");
  }, [day, time]);

  const endTime = time ? toTime(toMin(time) + stay * 60) : "";
  const ready = !!(day && time);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready) {
      setError("Pick a day and a time first.");
      return;
    }
    setStatus("sending");
    setError(null);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessId: business.id,
          customerName: form.name,
          customerEmail: form.email,
          customerPhone: form.phone,
          numberOfGuests: guests,
          bookingDate: dayIso,
          startTime: time,
          endTime,
          specialRequests: form.notes,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "We couldn't take that booking.");
      setBookingNumber(data.booking?.bookingNumber ? String(data.booking.bookingNumber) : null);
      setStatus("done");
    } catch (err) {
      setError((err as Error).message + " Please try again or call us.");
      setStatus("idle");
    }
  };

  const reset = () => {
    setStatus("idle");
    setBookingNumber(null);
    setDayIso("");
    setTime("");
    setForm({ name: "", email: "", phone: "", notes: "" });
  };

  const midday = day?.slots.filter((s) => toMin(s) < 17 * 60) ?? [];
  const evening = day?.slots.filter((s) => toMin(s) >= 17 * 60) ?? [];
  const done = status === "done";

  return (
    <section aria-label="Reservation" className="pb-24 sm:pb-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <form onSubmit={submit} className="mt-4 grid gap-12 lg:grid-cols-12 lg:gap-14">
          {/* ---------- builder ---------- */}
          <div className={cn("lg:col-span-7", done && "pointer-events-none opacity-40")} aria-hidden={done || undefined}>
            <Step n="i." label="Party">
              <div className="flex items-center gap-6">
                <button
                  type="button"
                  onClick={() => setGuests((g) => Math.max(1, g - 1))}
                  disabled={guests <= 1}
                  aria-label="Fewer guests"
                  className={cn(chip, chipOff, "flex h-12 w-12 items-center justify-center rounded-full border disabled:opacity-30")}
                >
                  <Minus className="h-4 w-4" aria-hidden />
                </button>
                <p className="min-w-[7ch] text-center" aria-live="polite">
                  <span className="font-display text-6xl font-semibold leading-none tabular-nums">{guests}</span>
                  <span className="mt-1 block text-xs uppercase tracking-[0.2em] text-muted-foreground">
                    {guests === 1 ? "guest" : "guests"}
                  </span>
                </p>
                <button
                  type="button"
                  onClick={() => setGuests((g) => Math.min(MAX_PARTY, g + 1))}
                  disabled={guests >= MAX_PARTY}
                  aria-label="More guests"
                  className={cn(chip, chipOff, "flex h-12 w-12 items-center justify-center rounded-full border disabled:opacity-30")}
                >
                  <Plus className="h-4 w-4" aria-hidden />
                </button>
              </div>
              {guests >= MAX_PARTY && business.phone && (
                <p className="mt-4 text-sm text-muted-foreground">
                  More than {MAX_PARTY}?{" "}
                  <a href={`tel:${business.phone}`} className="font-semibold text-foreground underline underline-offset-4">
                    Call us
                  </a>{" "}
                  and we&apos;ll set something up.
                </p>
              )}
            </Step>

            <Step n="ii." label="Day">
              <div className="-mx-5 flex snap-x scroll-px-5 gap-2 overflow-x-auto px-5 pb-2 [scrollbar-width:none] sm:mx-0 sm:scroll-px-0 sm:px-0 sm:[mask-image:linear-gradient(to_right,#000_85%,transparent)] [&::-webkit-scrollbar]:hidden">
                {!now &&
                  Array.from({ length: 7 }, (_, i) => (
                    <span key={`ph${i}`} className="h-24 w-[4.5rem] shrink-0 rounded-2xl border border-foreground/10" />
                  ))}
                {days.map((d, i) => {
                  const unavailable = d.closed || d.slots.length === 0;
                  const on = d.iso === dayIso;
                  return (
                    <button
                      key={d.iso}
                      type="button"
                      disabled={unavailable}
                      aria-pressed={on}
                      aria-label={`${fmt(d.date, { weekday: "long", day: "numeric", month: "long" })}${unavailable ? (d.closed ? ", closed" : ", no times left") : ""}`}
                      onClick={() => {
                        setDayIso(d.iso);
                        setTime("");
                        setError(null);
                      }}
                      className={cn(
                        chip,
                        "flex h-24 w-[4.5rem] shrink-0 snap-start flex-col items-center justify-center rounded-2xl border",
                        on ? chipOn : chipOff,
                        unavailable && "border-dashed opacity-40 hover:border-foreground/15",
                      )}
                    >
                      <span className="text-[0.65rem] font-semibold uppercase tracking-[0.15em]">
                        {i === 0 ? "Today" : fmt(d.date, { weekday: "short" })}
                      </span>
                      <span className="font-display text-3xl font-semibold leading-tight tabular-nums">
                        {d.date.getDate()}
                      </span>
                      <span className="text-[0.65rem] uppercase tracking-[0.15em] opacity-70">
                        {/* no slots = past closing or too short for the stay; bookings aren't counted here */}
                        {unavailable ? "Closed" : fmt(d.date, { month: "short" })}
                      </span>
                    </button>
                  );
                })}
              </div>
            </Step>

            <Step n="iii." label="Time">
              {!day ? (
                <p className="font-display text-xl italic text-muted-foreground">Pick a day to see open times.</p>
              ) : (
                <div className="space-y-5">
                  {[
                    { label: "Midday", slots: midday },
                    { label: "Evening", slots: evening },
                  ]
                    .filter((g) => g.slots.length)
                    .map((g) => (
                      <div key={g.label}>
                        <p className="mb-3 text-xs text-muted-foreground">{g.label}</p>
                        <div className="flex flex-wrap gap-2">
                          {g.slots.map((s) => (
                            <button
                              key={s}
                              type="button"
                              aria-pressed={s === time}
                              onClick={() => {
                                setTime(s);
                                setError(null);
                              }}
                              className={cn(chip, "h-11 rounded-full border px-4 text-sm tabular-nums", s === time ? chipOn : chipOff)}
                            >
                              {s}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </Step>

            <Step n="iv." label="Stay">
              <div className="inline-flex rounded-full border border-foreground/15 p-1">
                {STAYS.map((h) => (
                  <button
                    key={h}
                    type="button"
                    aria-pressed={h === stay}
                    onClick={() => setStay(h)}
                    className={cn(chip, "h-10 rounded-full px-5 text-sm", h === stay ? "bg-foreground text-background" : "hover:bg-foreground/5")}
                  >
                    {h} {h === 1 ? "hour" : "hours"}
                  </button>
                ))}
              </div>
            </Step>

            <Step n="v." label="You">
              <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
                <label className="block sm:col-span-2">
                  <span className="text-xs text-muted-foreground">Name</span>
                  <input
                    required
                    autoComplete="name"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className={underline}
                    placeholder="Who's the table for?"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-muted-foreground">Email</span>
                  <input
                    required
                    type="email"
                    autoComplete="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className={underline}
                    placeholder="For your confirmation"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-muted-foreground">Phone</span>
                  <input
                    required
                    type="tel"
                    autoComplete="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className={underline}
                    placeholder="In case we need you"
                  />
                </label>
                <label className="block sm:col-span-2">
                  <span className="text-xs text-muted-foreground">Anything we should know? (optional)</span>
                  <input
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    className={underline}
                    placeholder="Birthday, high chair, allergies…"
                  />
                </label>
              </div>
            </Step>
          </div>

          {/* ---------- ticket ---------- */}
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-28">
              <div className="text-night-foreground">
                <div className="rounded-t-[2rem] bg-night p-8 sm:p-10" style={notch("bottom")}>
                  <div className="flex items-start justify-between gap-6">
                    <div>
                      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.3em] text-night-muted">
                        Table reservation
                      </p>
                      <p className="mt-2 font-display text-3xl font-semibold leading-tight">{business.name}</p>
                    </div>
                    <p className="font-display text-sm italic text-night-muted">
                      No. {bookingNumber ?? "—"}
                    </p>
                  </div>

                  <dl className="mt-10 grid grid-cols-2 gap-x-6 gap-y-7">
                    <div className="col-span-2 flex items-end gap-4">
                      <dd className="font-display text-7xl font-semibold leading-[0.8] tabular-nums">
                        {String(guests).padStart(2, "0")}
                      </dd>
                      <dt className="pb-1 text-xs uppercase tracking-[0.2em] text-night-muted">
                        {guests === 1 ? "Guest" : "Guests"}
                      </dt>
                    </div>
                    <div>
                      <dt className="text-xs uppercase tracking-[0.2em] text-night-muted">Date</dt>
                      <dd className={cn("mt-1.5 font-display text-xl", !day && "text-night-foreground/30")}>
                        {day ? fmt(day.date, { weekday: "short", day: "numeric", month: "short" }) : "Choose a day"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs uppercase tracking-[0.2em] text-night-muted">Time</dt>
                      <dd className={cn("mt-1.5 font-display text-xl tabular-nums", !time && "text-night-foreground/30")}>
                        {time ? `${time} – ${endTime}` : "Choose a time"}
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-xs uppercase tracking-[0.2em] text-night-muted">Under the name</dt>
                      <dd className={cn("mt-1.5 truncate font-display text-xl", !form.name && "text-night-foreground/30")}>
                        {form.name || "Your name"}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="rounded-b-[2rem] bg-night px-8 pb-8 sm:px-10 sm:pb-10" style={notch("top")} aria-live="polite">
                  <div className="mb-8 border-t-2 border-dashed border-night-foreground/15 sm:mb-10" aria-hidden />
                  {done ? (
                    <div className="flex items-center gap-6">
                      <div
                        className="flex h-24 w-24 shrink-0 -rotate-12 flex-col items-center justify-center rounded-full border-2 border-night-accent text-night-accent motion-safe:animate-in motion-safe:zoom-in-150 motion-safe:fade-in motion-safe:duration-300"
                        aria-hidden
                      >
                        <span className="text-[0.6rem] font-bold uppercase tracking-[0.2em]">Requested</span>
                        <span className="font-display text-lg font-semibold">✓</span>
                      </div>
                      <div>
                        <p className="font-display text-2xl">See you soon.</p>
                        <p className="mt-1 text-sm text-night-muted">
                          Your request is in. We&apos;ll email {form.email} once it&apos;s confirmed.
                        </p>
                        <button type="button" onClick={reset} className="mt-3 text-sm font-semibold underline underline-offset-4 hover:text-night-accent">
                          Book another table
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <button
                        type="submit"
                        disabled={status === "sending"}
                        className="h-14 w-full rounded-full bg-night-accent text-sm font-semibold text-night transition-colors hover:bg-night-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-night-accent focus-visible:ring-offset-2 focus-visible:ring-offset-night disabled:opacity-60"
                      >
                        {status === "sending" ? <Busy>Sending…</Busy> : ready ? "Request this table" : "Choose a day & time"}
                      </button>
                      {error && (
                        <p role="alert" className="mt-4 text-sm text-night-accent">
                          {error}
                        </p>
                      )}
                      <p className="mt-5 text-center text-xs text-night-muted">
                        Tables are allocated on arrival · Please arrive 5 minutes early
                      </p>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
}
