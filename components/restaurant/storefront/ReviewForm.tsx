"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, PenLine, Star } from "lucide-react";
import { cn } from "@restura/lib/utils";
import { fieldLabel, inkButton } from "./styles";
import Busy from "@restura/components/custom/Busy";

const WORDS = ["", "Not for me", "It was okay", "Good", "Really good", "Unforgettable"];

/** The guest-book page: a rating, a name and a note on ruled lines. */
export default function ReviewForm({ businessId, base }: { businessId: string; base: string }) {
  const [hover, setHover] = useState(0);
  const [form, setForm] = useState({ customerName: "", rating: 0, comment: "" });
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  const shown = hover || form.rating;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.rating) {
      setError("Tap a star to rate your visit.");
      return;
    }
    setStatus("sending");
    setError(null);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ businessId, ...form }),
      });
      if (!res.ok) throw new Error();
      setStatus("done");
    } catch {
      setError("We couldn't save your note. Please try again.");
      setStatus("idle");
    }
  };

  if (status === "done") {
    return (
      <div className="py-10" aria-live="polite">
        <div className="flex h-28 w-28 -rotate-12 flex-col items-center justify-center rounded-full border-2 border-primary text-primary motion-safe:animate-in motion-safe:zoom-in-150 motion-safe:fade-in motion-safe:duration-300">
          <span className="text-[0.6rem] font-bold uppercase tracking-[0.2em]">Signed</span>
          <span className="font-display text-2xl italic">{form.customerName.trim().charAt(0).toUpperCase()}</span>
        </div>
        <p className="mt-10 font-display text-4xl leading-tight sm:text-5xl">
          Thank you, {form.customerName.split(" ")[0]}.{" "}
          <span className="italic text-primary">Your note is in the book.</span>
        </p>
        <Link href={`${base}#reviews`} className={cn(inkButton, "mt-10")}>
          Read the guest book <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-12">
      <div role="group" aria-labelledby="gb-rating">
        <p id="gb-rating" className={fieldLabel}>
          How was it?
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-3">
          <div className="-ml-2 flex" onMouseLeave={() => setHover(0)}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => {
                  setForm({ ...form, rating: n });
                  setError(null);
                }}
                onMouseEnter={() => setHover(n)}
                aria-label={`${n} star${n > 1 ? "s" : ""}: ${WORDS[n]}`}
                aria-pressed={form.rating === n}
                className="flex h-14 w-14 items-center justify-center rounded-full transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:hover:scale-100"
              >
                <Star
                  className={cn("h-10 w-10 transition-colors", n <= shown ? "fill-primary text-primary" : "text-foreground/20")}
                  aria-hidden
                />
              </button>
            ))}
          </div>
          <span className="min-h-[2.5rem] font-display text-3xl italic text-primary" aria-live="polite">
            {WORDS[shown]}
          </span>
        </div>
      </div>

      <label className="block">
        <span className={fieldLabel}>Your name</span>
        <input
          required
          autoComplete="name"
          value={form.customerName}
          onChange={(e) => setForm({ ...form, customerName: e.target.value })}
          className="h-14 w-full rounded-none border-0 border-b border-foreground/20 bg-transparent px-0 font-display text-3xl focus:border-foreground focus:outline-none"
        />
      </label>

      <label className="block">
        <span className={fieldLabel}>Your note</span>
        <textarea
          required
          rows={5}
          value={form.comment}
          onChange={(e) => setForm({ ...form, comment: e.target.value })}
          placeholder="What did you have? What should the next guest order?"
          className="block w-full resize-none border-0 bg-transparent px-0 font-display text-2xl leading-[3rem] placeholder:text-foreground/30 focus:outline-none [background-attachment:local] [background-image:repeating-linear-gradient(to_bottom,transparent_0,transparent_calc(3rem-1px),hsl(var(--foreground)/0.15)_calc(3rem-1px),hsl(var(--foreground)/0.15)_3rem)]"
        />
      </label>

      {error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}

      <button type="submit" disabled={status === "sending"} className={inkButton}>
        <PenLine className="h-4 w-4" aria-hidden />
        {status === "sending" ? <Busy>Signing…</Busy> : "Sign the book"}
      </button>
    </form>
  );
}
