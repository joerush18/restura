import React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@restura/lib/utils";

/** On the home page dishes link to the order page instead of adding to a cart in place. */
export default function DishOrderLink({
  base,
  dish,
  variant = "pill",
  className,
}: {
  base: string;
  dish: { id: string; title: string; isAvailable?: boolean };
  variant?: "pill" | "compact";
  className?: string;
}) {
  if (dish.isAvailable === false) {
    return (
      <span className={cn("text-xs font-semibold uppercase tracking-wider text-muted-foreground", className)}>
        Sold out
      </span>
    );
  }
  return (
    <Link
      href={`${base}/order#dish-${dish.id}`}
      aria-label={`Order ${dish.title}`}
      className={cn(
        "group inline-flex h-11 items-center justify-center gap-2 rounded-full bg-foreground text-background transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        variant === "pill" ? "px-5 text-sm font-semibold" : "w-11",
        className,
      )}
    >
      {variant === "pill" && "Order this"}
      <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
    </Link>
  );
}
