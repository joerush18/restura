import React from "react";
import { ArrowUpRight } from "lucide-react";
import SectionHeading from "./SectionHeading";

type Social = Partial<Record<"facebook" | "instagram" | "twitter" | "linkedin" | "whatsApp", string>> | null;

/** Three direct ways to reach the restaurant. No form: there is no inbox behind one. */
export default function VisitSection({
  business,
}: {
  business: { address: string | null; phone: string; email: string; SocialAccount?: Social };
}) {
  const items = [
    business.address && {
      label: "Find us",
      value: business.address,
      action: "Get directions",
      href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(business.address)}`,
      external: true,
    },
    business.phone && {
      label: "Call us",
      value: business.phone,
      action: "Call now",
      href: `tel:${business.phone}`,
    },
    business.email && {
      label: "Write to us",
      value: business.email,
      action: "Send an email",
      href: `mailto:${business.email}`,
    },
  ].filter(Boolean) as { label: string; value: string; action: string; href: string; external?: boolean }[];

  return (
    <section id="contact" className="scroll-mt-20 border-t border-foreground/10 py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <SectionHeading index="07" eyebrow="Visit" title="Come say" accent="hello." />

        <ul className="mt-16 grid border-t border-foreground/10 md:grid-cols-3">
          {items.map((item, i) => (
            <li
              key={item.label}
              className={`border-b border-foreground/10 py-8 md:border-b-0 md:py-10 ${i > 0 ? "md:border-l md:pl-10" : ""} ${i < items.length - 1 ? "md:pr-10" : ""}`}
            >
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-muted-foreground">{item.label}</p>
              <p className="mt-4 break-words font-display text-2xl leading-snug sm:text-3xl">{item.value}</p>
              <a
                href={item.href}
                {...(item.external ? { target: "_blank", rel: "noreferrer" } : {})}
                className="group mt-6 inline-flex items-center gap-1.5 text-sm font-semibold underline decoration-foreground/25 decoration-1 underline-offset-[6px] transition-colors hover:text-primary hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {item.action}
                <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
