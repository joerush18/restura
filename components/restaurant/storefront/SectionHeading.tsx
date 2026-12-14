import React from "react";
import { cn } from "@restura/lib/utils";

/** Editorial heading: numbered eyebrow, serif title with an italic accent word. */
export default function SectionHeading({
  index,
  eyebrow,
  title,
  accent,
  description,
  align = "left",
  tone = "paper",
  className,
}: {
  index?: string;
  eyebrow: string;
  title: string;
  accent?: string;
  description?: string;
  align?: "left" | "center";
  tone?: "paper" | "night";
  className?: string;
}) {
  const night = tone === "night";
  return (
    <div className={cn(align === "center" && "mx-auto text-center", "max-w-3xl", className)}>
      <p
        className={cn(
          "flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.25em]",
          align === "center" && "justify-center",
          night ? "text-night-highlight" : "text-highlight",
        )}
      >
        {index && <span className="tabular-nums">{index}</span>}
        <span className={cn("h-px w-10", night ? "bg-night-highlight/60" : "bg-highlight/60")} aria-hidden />
        {eyebrow}
      </p>
      <h2
        className={cn(
          "mt-4 text-4xl font-semibold leading-[1.05] sm:text-5xl lg:text-6xl",
          night ? "text-night-foreground" : "text-foreground",
        )}
      >
        {title}
        {accent && (
          <>
            {" "}
            <em className={cn("font-normal italic", night ? "text-night-accent" : "text-primary")}>
              {accent}
            </em>
          </>
        )}
      </h2>
      {description && (
        <p
          className={cn(
            "mt-5 text-base leading-relaxed sm:text-lg",
            night ? "text-night-muted" : "text-muted-foreground",
          )}
        >
          {description}
        </p>
      )}
    </div>
  );
}
