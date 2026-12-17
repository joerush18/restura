import { BadgePercent } from "lucide-react";
import { cn } from "@restura/lib/utils";
import type { StorefrontDeals } from "@restura/services/deal.service";

const money = (n: number) => (Number.isInteger(n) ? `$${n}` : `$${n.toFixed(2)}`);

/** A slim strip of the automatic deals: the ones on now, then the later ones with their days and hours. */
export default function DealBanner({
  deals,
  className = "",
  bare = false,
  loud = false,
}: {
  deals: StorefrontDeals["banner"];
  className?: string;
  /** No page-width wrapper (inside the hero). */
  bare?: boolean;
  /** Hero style: a deal on now is filled with the brand colour, a later one gets a coloured outline. */
  loud?: boolean;
}) {
  if (!deals.length) return null;
  return (
    <div className={`${bare ? "" : "mx-auto max-w-7xl px-5 sm:px-8"} ${className}`}>
      <ul aria-label="Deals" className="flex flex-wrap gap-2">
        {deals.map((d) => (
          <li
            key={d.id}
            className={cn(
              "inline-flex max-w-full items-start gap-2 rounded-2xl border px-4 py-2 text-sm leading-snug sm:rounded-full",
              loud && "px-5 py-3 text-base shadow-elevated",
              loud && d.live && "border-primary bg-primary text-primary-foreground [&_*]:text-primary-foreground",
              loud && !d.live && "border-2 border-primary/60 bg-card",
              !loud && (d.live ? "border-primary/25 bg-primary/10" : "border-foreground/15 bg-card"),
            )}
          >
            <BadgePercent className={cn("mt-0.5 h-4 w-4 shrink-0 text-primary", loud && "h-5 w-5")} aria-hidden />
            {/* One run of text, so on a phone it wraps like a sentence instead of splitting into columns. */}
            <span className="min-w-0">
              {/* Skip the short text when the name already says it ("Free delivery over $25"). */}
              {!d.name.toLowerCase().includes(d.badge.toLowerCase()) && <span className="font-semibold text-primary">{d.badge} </span>}
              <span className="text-foreground/80">
                {d.name}
                {d.minSubtotal && !/\d/.test(d.name) ? ` · orders over ${money(d.minSubtotal)}` : ""}
              </span>
              {d.live ? (
                <span className="ml-2 inline-block rounded-full bg-primary px-2 ring-1 ring-current py-0.5 align-middle text-[11px] font-semibold uppercase tracking-wide text-primary-foreground">On now</span>
              ) : (
                d.when && <span className="whitespace-nowrap text-muted-foreground"> · {d.when}</span>
              )}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
