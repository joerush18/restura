"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, ExternalLink, Sparkles } from "lucide-react";
import { cn } from "@restura/lib/utils";
import { useToast } from "@restura/components/ui/use-toast";
import { useAccent } from "@restura/components/theme/AccentScope";
import { updateAppearance } from "@restura/actions/appearance/action";
import Link from "next/link";
import { usePlan } from "@restura/components/dashboard/plan/PlanProvider";
import {
  DASHBOARD_ACCENTS,
  STOREFRONT_PALETTES,
  type DashboardAccent,
  type StorefrontPalette,
} from "@restura/lib/themes";

/** Saves the latest choice after a short pause, so arrowing through options sends one request. */
function useDebouncedSave<T>(save: (v: T) => Promise<boolean>, onFail: () => void) {
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const seq = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (value: T) => {
    clearTimeout(timer.current);
    const mine = ++seq.current;
    timer.current = setTimeout(async () => {
      const ok = await save(value);
      if (!ok && mine === seq.current) onFail();
    }, 400);
  };
}

function Section({
  id,
  title,
  description,
  action,
  children,
}: {
  id: string;
  title: string;
  description: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="surface p-5 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 id={id} className="text-base font-semibold">
            {title}
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{description}</p>
        </div>
        {action}
      </div>
      <div className="mt-6">{children}</div>
    </section>
  );
}

/** Radio card: a real radio input (keyboard arrows work), styled as a tile. */
function Option({
  name,
  value,
  checked,
  onSelect,
  label,
  hint,
  children,
}: {
  name: string;
  value: string;
  checked: boolean;
  onSelect: () => void;
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="group relative block cursor-pointer">
      <input type="radio" name={name} value={value} checked={checked} onChange={onSelect} className="peer sr-only" />
      <div
        className={cn(
          "overflow-hidden rounded-xl border bg-card transition-all peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background",
          checked ? "border-primary shadow-card ring-1 ring-primary" : "border-border hover:border-foreground/30",
        )}
      >
        {children}
        <div className="flex items-center justify-between gap-2 border-t border-border px-3 py-2.5">
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium">{label}</span>
            {hint && <span className="block truncate text-xs text-muted-foreground">{hint}</span>}
          </span>
          <span
            className={cn(
              "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors",
              checked ? "border-primary bg-primary text-primary-foreground" : "border-border",
            )}
            aria-hidden
          >
            {checked && <Check className="h-3 w-3" strokeWidth={3} />}
          </span>
        </div>
      </div>
    </label>
  );
}

/** Tiny dashboard drawn with the accent's own CSS variables (light or dark follows the app). */
function DashboardPreview({ accent }: { accent: DashboardAccent }) {
  return (
    <div data-accent={accent} className="flex h-28 bg-background" aria-hidden>
      <div className="flex w-[38%] flex-col gap-1.5 border-r border-border bg-card p-2.5">
        <span className="mb-1 h-2 w-8 rounded-full bg-primary" />
        <span className="flex h-4 items-center rounded bg-accent px-1.5">
          <span className="h-1 w-8 rounded-full bg-accent-foreground" />
        </span>
        <span className="h-1 w-10 rounded-full bg-muted-foreground/30" />
        <span className="h-1 w-7 rounded-full bg-muted-foreground/30" />
        <span className="h-1 w-9 rounded-full bg-muted-foreground/30" />
      </div>
      <div className="flex flex-1 flex-col gap-2 p-2.5">
        <div className="flex items-center justify-between">
          <span className="h-1.5 w-10 rounded-full bg-foreground/70" />
          <span className="h-4 w-10 rounded-md bg-primary" />
        </div>
        <div className="flex-1 rounded-md border border-border bg-card p-2">
          <div className="flex h-full items-end gap-1">
            {[40, 65, 50, 85, 60, 95].map((h) => (
              <span
                key={h}
                className={cn("flex-1 rounded-t-sm", h === 95 ? "bg-primary" : "bg-primary/25")}
                style={{ height: `${h}%` }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Tiny website hero drawn with the palette's own CSS variables. */
function WebsitePreview({ palette, name }: { palette: StorefrontPalette; name: string }) {
  const words = name.trim().split(/\s+/);
  const lead = words.length > 1 ? words.slice(0, -1).join(" ") : "";
  const last = words[words.length - 1];
  return (
    <div data-palette={palette} className="storefront flex h-40 flex-col bg-background text-foreground" aria-hidden>
      <div className="flex-1 px-4 pt-3.5">
        <p className="text-[0.5rem] font-semibold uppercase tracking-[0.25em] text-highlight">Est. · Menu · Visit</p>
        <p className="mt-1.5 truncate font-display text-xl font-semibold leading-tight">
          {lead} <span className="italic text-primary">{last}</span>
        </p>
        <div className="mt-2.5 flex gap-1.5">
          <span className="rounded-full bg-primary px-2.5 py-1 text-[0.55rem] font-semibold text-primary-foreground">
            Order online
          </span>
          <span className="rounded-full border border-foreground/70 px-2.5 py-1 text-[0.55rem] font-semibold">
            Book a table
          </span>
        </div>
      </div>
      <div className="flex items-center gap-2 bg-night px-4 py-2.5 text-night-foreground">
        <span className="text-[0.6rem] text-night-highlight">✦</span>
        <span className="font-display text-[0.7rem] italic">Made today,</span>
        <span className="font-display text-[0.7rem] italic text-night-accent">served warm.</span>
      </div>
    </div>
  );
}

export default function AppearanceSettings({
  businessId,
  businessName,
  initialPalette,
}: {
  businessId: string;
  businessName: string;
  initialPalette: StorefrontPalette;
}) {
  const { toast } = useToast();
  const plan = usePlan();
  const { accent, setAccent } = useAccent();
  const [palette, setPalette] = useState(initialPalette);
  const savedAccent = useRef(accent);
  const savedPalette = useRef(initialPalette);

  const saveAccent = useDebouncedSave<DashboardAccent>(
    async (v) => {
      const res = await updateAppearance(businessId, { dashboardTheme: v });
      if (res.ok) {
        savedAccent.current = v;
        toast({ title: "Dashboard theme saved" });
      } else toast({ variant: "destructive", title: "Couldn't save theme", description: res.error });
      return res.ok;
    },
    () => setAccent(savedAccent.current),
  );

  const savePalette = useDebouncedSave<StorefrontPalette>(
    async (v) => {
      const res = await updateAppearance(businessId, { storefrontTheme: v });
      if (res.ok) {
        savedPalette.current = v;
        toast({ title: "Website theme saved", description: "Your public page now uses it." });
      } else toast({ variant: "destructive", title: "Couldn't save theme", description: res.error });
      return res.ok;
    },
    () => setPalette(savedPalette.current),
  );

  return (
    <div className="space-y-6">
      {!plan.can("themes") && (
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-2xl bg-highlight/10 p-4 text-sm text-highlight">
          <Sparkles className="h-4 w-4 shrink-0" aria-hidden />
          Themes and colours are part of Pro. Preview them here — saving one needs Pro.
          <Link href={`/${businessId}/settings/plan`} className="font-semibold underline underline-offset-4">
            See plans
          </Link>
        </p>
      )}
      <Section
        id="dash-theme"
        title="Dashboard"
        description="The accent colour for buttons, links, highlights and the active menu item. It adapts to light and dark mode on its own."
      >
        <div role="radiogroup" aria-labelledby="dash-theme" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-7">
          {DASHBOARD_ACCENTS.map((a) => (
            <Option
              key={a.id}
              name="dashboard-accent"
              value={a.id}
              label={a.name}
              checked={accent === a.id}
              onSelect={() => {
                setAccent(a.id); // preview immediately
                saveAccent(a.id);
              }}
            >
              <DashboardPreview accent={a.id} />
            </Option>
          ))}
        </div>
      </Section>

      <Section
        id="site-theme"
        title="Website"
        description="Colours for your public restaurant page, the order, booking and review pages included."
        action={
          <a
            href={`/restaurant/${businessId}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-9 shrink-0 items-center gap-2 rounded-lg border border-border px-3 text-sm font-medium transition-colors hover:bg-muted"
          >
            View website <ExternalLink className="h-3.5 w-3.5" aria-hidden />
          </a>
        }
      >
        <div role="radiogroup" aria-labelledby="site-theme" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
          {STOREFRONT_PALETTES.map((p) => (
            <Option
              key={p.id}
              name="website-palette"
              value={p.id}
              label={p.name}
              hint={p.mood}
              checked={palette === p.id}
              onSelect={() => {
                setPalette(p.id);
                savePalette(p.id);
              }}
            >
              <WebsitePreview palette={p.id} name={businessName} />
            </Option>
          ))}
        </div>
      </Section>
    </div>
  );
}
