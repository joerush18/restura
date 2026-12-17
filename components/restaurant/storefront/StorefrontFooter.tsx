import React from "react";
import Link from "next/link";

type Social = Partial<Record<"facebook" | "instagram" | "twitter" | "linkedin" | "whatsApp", string>> | null;

const nav = (base: string) => [
  { href: `${base}/order`, label: "Order online" },
  { href: `${base}/reserve`, label: "Book a table" },
  { href: `${base}/track`, label: "Track your order" },
  { href: `${base}/review`, label: "Write a review" },
  { href: `${base}#story`, label: "Story" },
  { href: `${base}#contact`, label: "Visit" },
];

const SOCIAL_LABELS: Record<string, string> = {
  instagram: "Instagram",
  facebook: "Facebook",
  twitter: "X / Twitter",
  linkedin: "LinkedIn",
  whatsApp: "WhatsApp",
};

/** Quiet footer: oversized wordmark, one row of links, legal line. */
export default function StorefrontFooter({
  business,
  base,
  branded = true,
}: {
  business: { name: string | null; SocialAccount?: Social };
  base: string;
  /** Free plan: show "Powered by Restura". */
  branded?: boolean;
}) {
  const name = business.name || "Restaurant";
  const socials = Object.entries(SOCIAL_LABELS)
    .map(([key, label]) => ({ label, href: (business.SocialAccount as any)?.[key] as string | undefined }))
    .filter((s): s is { label: string; href: string } => !!s.href && /^https?:\/\//.test(s.href));

  return (
    <footer className="bg-night text-night-foreground">
      <div className="mx-auto max-w-7xl px-5 pt-20 sm:px-8">
        <div className="flex flex-col gap-10 md:flex-row md:items-end md:justify-between">
          <nav aria-label="Footer" className="flex flex-wrap gap-x-8 gap-y-3 text-sm">
            {nav(base).map((l) => (
              <Link key={l.href} href={l.href} className="text-night-muted transition-colors hover:text-night-foreground">
                {l.label}
              </Link>
            ))}
          </nav>
          {socials.length > 0 && (
            <ul className="flex flex-wrap gap-x-6 gap-y-3 text-sm">
              {socials.map((s) => (
                <li key={s.label}>
                  <a href={s.href} target="_blank" rel="noreferrer" className="text-night-muted transition-colors hover:text-night-foreground">
                    {s.label} ↗
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        <p
          className="mt-16 select-none break-words font-display text-[clamp(3.5rem,14vw,12rem)] font-semibold leading-[0.95] tracking-tight text-night-foreground"
          aria-hidden
        >
          {name}
          <span className="text-night-accent">.</span>
        </p>

        <div className="mt-14 flex flex-col gap-3 border-t border-night-foreground/10 py-8 text-xs text-night-muted sm:flex-row sm:justify-between">
          <p>
            © {new Date().getFullYear()} {name}
          </p>
          {branded && (
            <p>
              Powered by{" "}
              <a href="/" className="font-semibold text-night-foreground underline-offset-4 hover:underline">
                Restura
              </a>
            </p>
          )}
        </div>
      </div>
    </footer>
  );
}
