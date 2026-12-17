"use client";

import React, { useState } from "react";
import { Check, Eye, Lock } from "lucide-react";
import { cn } from "@restura/lib/utils";
import { useToast } from "@restura/components/ui/use-toast";
import { Switch } from "@restura/components/ui/switch";
import Busy from "@restura/components/custom/Busy";
import { ImageSelector } from "@restura/components/custom/CustomImageSelector";
import { updateAppearance } from "@restura/actions/appearance/action";
import {
  HEADLINE_MAX,
  LOCKED_SECTIONS,
  STOREFRONT_TEMPLATES,
  isFreeTemplate,
  ownPalette,
  type SectionId,
  type SectionState,
  type TemplateId,
} from "@restura/lib/storefront/templates";

/** A tiny front page drawn in the template's own fonts, shapes and colours. */
export function TemplatePreview({ id, name, palette }: { id: TemplateId; name: string; palette?: string }) {
  return (
    <div data-template={id} data-palette={palette ?? ownPalette(id)} className="storefront flex h-40 flex-col bg-background p-4 text-foreground" aria-hidden>
      <p className="truncate text-2xl font-semibold leading-tight" style={{ fontFamily: "var(--font-display)" }}>
        {name}
      </p>
      <p className="mt-1 truncate text-[0.65rem] text-muted-foreground" style={{ fontFamily: "var(--font-sans)" }}>
        Menu, ordering and bookings
      </p>
      <div className="mt-auto flex gap-1.5" style={{ fontFamily: "var(--font-sans)" }}>
        <span className="rounded-[var(--radius-control)] bg-primary px-2.5 py-1 text-[0.55rem] font-semibold text-primary-foreground">Order</span>
        <span className="rounded-[var(--radius-control)] border border-foreground/60 px-2.5 py-1 text-[0.55rem] font-semibold">Book a table</span>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-1.5">
        {[0, 1, 2].map((i) => (
          <span key={i} className="h-5 rounded-[var(--radius-card)] bg-card ring-1 ring-border" />
        ))}
      </div>
    </div>
  );
}

/** Ten templates as radio cards, each with a link to preview it on the owner's own site. */
export function TemplatePicker({
  businessId,
  businessName,
  value,
  canPro,
  onChange,
}: {
  businessId: string;
  businessName: string;
  value: TemplateId;
  canPro: boolean;
  onChange: (id: TemplateId) => void;
}) {
  return (
    <div role="radiogroup" aria-label="Website template" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
      {STOREFRONT_TEMPLATES.map((t) => {
        const locked = !canPro && !isFreeTemplate(t.id);
        const checked = value === t.id;
        return (
          <div key={t.id} className="flex flex-col">
            <label className="group relative block cursor-pointer">
              <input type="radio" name="website-template" value={t.id} checked={checked} onChange={() => onChange(t.id)} className="peer sr-only" />
              <div
                className={cn(
                  "overflow-hidden rounded-xl border bg-card transition-all peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background",
                  checked ? "border-primary shadow-card ring-1 ring-primary" : "border-border hover:border-foreground/30",
                )}
              >
                <TemplatePreview id={t.id} name={businessName} />
                <div className="flex items-center justify-between gap-2 border-t border-border px-3 py-2.5">
                  <span className="min-w-0">
                    <span className="flex items-center gap-1.5 text-sm font-medium">
                      {t.name}
                      {t.plan === "PRO" && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-highlight/10 px-1.5 py-0.5 text-[0.65rem] font-semibold text-highlight">
                          {locked && <Lock className="h-2.5 w-2.5" aria-hidden />}
                          Pro
                        </span>
                      )}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">{t.bestFor}</span>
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
            <a
              href={`/api/storefront/preview?b=${encodeURIComponent(businessId)}&t=${t.id}`}
              target="_blank"
              rel="noreferrer"
              className="mt-1.5 inline-flex h-8 items-center gap-1.5 self-start rounded-full px-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Eye className="h-3.5 w-3.5" aria-hidden />
              Preview {t.name} on my site
            </a>
          </div>
        );
      })}
    </div>
  );
}

const SECTION_LABELS: Record<SectionId, string> = {
  favourites: "Most-ordered dishes",
  menu: "Menu",
  gallery: "Photo gallery",
  story: "About and hours",
  reviews: "Reviews",
  visit: "Address and opening hours",
};

/** Headline, hero photo and which sections show. Free and Pro alike. */
export function FrontPageSettings({
  businessId,
  businessName,
  initialHeadline,
  initialHero,
  initialSections,
}: {
  businessId: string;
  businessName: string;
  initialHeadline: string;
  initialHero: string;
  initialSections: SectionState;
}) {
  const { toast } = useToast();
  const [headline, setHeadline] = useState(initialHeadline);
  const [savedHeadline, setSavedHeadline] = useState(initialHeadline);
  const [hero, setHero] = useState(initialHero);
  const [sections, setSections] = useState(initialSections);
  const [saving, setSaving] = useState(false);

  async function save(changes: Parameters<typeof updateAppearance>[1], done: string) {
    const res = await updateAppearance(businessId, changes);
    if (res.ok) toast({ title: done });
    else toast({ variant: "destructive", title: "Couldn't save", description: res.error });
    return res.ok;
  }

  async function saveHeadline(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    if (await save({ storefrontHeadline: headline }, "Headline saved")) setSavedHeadline(headline.trim());
    setSaving(false);
  }

  async function saveHero(url: string) {
    const before = hero;
    setHero(url);
    if (!(await save({ storefrontHero: url }, url ? "Front photo saved" : "Using a dish photo again"))) setHero(before);
  }

  async function toggle(id: SectionId, show: boolean) {
    const before = sections;
    const next = sections.map((s) => (s.id === id ? { ...s, hidden: !show } : s));
    setSections(next);
    if (!(await save({ storefrontSections: next }, show ? `${SECTION_LABELS[id]} shown` : `${SECTION_LABELS[id]} hidden`))) setSections(before);
  }

  const dirty = headline.trim() !== savedHeadline;

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div className="space-y-6">
        <form onSubmit={saveHeadline}>
          <label htmlFor="site-headline" className="text-sm font-medium">
            Headline
          </label>
          <p className="mt-0.5 text-xs text-muted-foreground">The big line at the top of your site. Leave it empty to show your restaurant’s name.</p>
          <div className="mt-2 flex gap-2">
            <input
              id="site-headline"
              value={headline}
              maxLength={HEADLINE_MAX}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder={businessName}
              className="h-10 min-w-0 flex-1 rounded-full border border-input bg-background px-4 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            <button
              type="submit"
              disabled={!dirty || saving}
              className="inline-flex h-10 items-center rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            >
              {saving ? <Busy>Saving…</Busy> : "Save"}
            </button>
          </div>
          <p className="mt-1 text-right text-xs tabular-nums text-muted-foreground" aria-live="polite">
            {headline.length}/{HEADLINE_MAX}
          </p>
        </form>

        <div>
          <p className="text-sm font-medium">Front photo</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Without one, your site shows your first dish that has a photo.</p>
          <div className="mt-2 max-w-sm">
            <ImageSelector selected={hero} onChange={saveHero} placeholder="Upload a photo" />
          </div>
          {hero && (
            <button
              type="button"
              onClick={() => saveHero("")}
              className="mt-2 inline-flex h-9 items-center rounded-full border border-border px-4 text-sm font-medium transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Use a dish photo
            </button>
          )}
        </div>
      </div>

      <fieldset>
        <legend className="text-sm font-medium">Sections</legend>
        <p className="mt-0.5 text-xs text-muted-foreground">Sections with nothing to show yet, like reviews before your first one, stay hidden on their own.</p>
        <ul className="mt-3 divide-y divide-border rounded-2xl border border-border">
          {sections.map((s) => {
            const locked = LOCKED_SECTIONS.includes(s.id);
            return (
              <li key={s.id} className="flex items-center justify-between gap-4 px-4 py-3">
                <label htmlFor={`section-${s.id}`} className="text-sm">
                  Show {SECTION_LABELS[s.id].toLowerCase()}
                  {locked && <span className="block text-xs text-muted-foreground">Always on</span>}
                </label>
                <Switch id={`section-${s.id}`} checked={!s.hidden} disabled={locked} onCheckedChange={(v) => toggle(s.id, v)} />
              </li>
            );
          })}
        </ul>
      </fieldset>
    </div>
  );
}
