"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { paymentsEnabled } from "@restura/lib/payments/enabled";
import { Bell, Building2, Clock, CreditCard, Mail, MessagesSquare, Palette, Users2, Wallet } from "lucide-react";
import { useAccess } from "@restura/components/dashboard/team/AccessProvider";
import { canOpen } from "@restura/lib/team/permissions";
import { cn } from "@restura/lib/utils";

const ITEMS = [
  { href: "", label: "Restaurant details", icon: Building2 },
  { href: "hours", label: "Opening hours", icon: Clock },
  { href: "payments", label: "Payments", icon: Wallet },
  { href: "alerts", label: "Alerts & sounds", icon: Bell },
  { href: "emails", label: "Emails", icon: Mail },
  { href: "assistant", label: "Guest assistant", icon: MessagesSquare },
  { href: "appearance", label: "Appearance", icon: Palette },
  { href: "team", label: "Team", icon: Users2 },
  { href: "plan", label: "Plan", icon: CreditCard },
] as const;

/** Settings' own menu: a column on desktop, a scrolling row of pills on phones. */
export default function SettingsNav({ restaurantId }: { restaurantId: string }) {
  const sub = usePathname().split("/")[3] ?? "";
  const access = useAccess();

  return (
    <nav aria-label="Settings" className="-mx-4 overflow-x-auto px-4 md:mx-0 md:overflow-visible md:px-0">
      <ul className="flex gap-2 md:flex-col md:gap-1">
        {ITEMS.filter((i) => (i.href !== "payments" || paymentsEnabled()) && canOpen(access.permissions, access.owner, i.href ? `settings/${i.href}` : "settings")).map(({ href, label, icon: Icon }) => {
          const base = "flex h-10 shrink-0 items-center gap-3 whitespace-nowrap rounded-full px-4 text-sm font-medium transition-colors md:rounded-2xl";
          const active = sub === href;
          return (
            <li key={label}>
              <Link
                href={`/${restaurantId}/settings${href ? `/${href}` : ""}`}
                aria-current={active ? "page" : undefined}
                className={cn(
                  base,
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active ? "bg-primary text-primary-foreground" : "border border-border bg-card hover:bg-muted md:border-0 md:bg-transparent"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Each settings page opens with this: a title and one line on what it does. */
export function SettingsSection({ title, hint, children }: { title: string; hint: string; children: React.ReactNode }) {
  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{hint}</p>
      </div>
      {children}
    </section>
  );
}
