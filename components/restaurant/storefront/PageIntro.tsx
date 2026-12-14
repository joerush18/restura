import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

/** Opening block for the storefront's inner pages (order, reserve, review). */
export default function PageIntro({
  base,
  restaurant,
  eyebrow,
  title,
  accent,
  description,
  aside,
}: {
  base: string;
  restaurant: string;
  eyebrow: string;
  title: string;
  accent: string;
  description?: string;
  aside?: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-7xl px-5 pt-32 sm:px-8 sm:pt-40">
      <Link
        href={base}
        className="group inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" aria-hidden />
        {restaurant}
      </Link>
      <div className="mt-10 flex flex-col gap-8 border-b border-foreground/10 pb-12 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-highlight">{eyebrow}</p>
          <h1 className="mt-4 text-5xl font-semibold leading-[0.95] tracking-tight sm:text-7xl">
            {title} <span className="italic text-primary">{accent}</span>
          </h1>
          {description && <p className="mt-6 max-w-xl text-lg text-muted-foreground">{description}</p>}
        </div>
        {aside}
      </div>
    </div>
  );
}
