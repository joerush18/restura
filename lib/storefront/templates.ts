// Website templates: which look a restaurant's site gets. Pure (no imports) so it runs under node --test.

export const STOREFRONT_TEMPLATES = [
  { id: "bistro", name: "Bistro", plan: "FREE", bestFor: "Sit-down restaurants" },
  { id: "corner", name: "Corner", plan: "FREE", bestFor: "Takeaways, cafés, momo shops" },
  { id: "maison", name: "Maison", plan: "PRO", bestFor: "Fine dining, date night" },
  { id: "street", name: "Street", plan: "PRO", bestFor: "Burgers, street food, bars" },
  { id: "studio", name: "Studio", plan: "PRO", bestFor: "Cafés, ramen, wine bars" },
  { id: "gazette", name: "Gazette", plan: "PRO", bestFor: "Delis, diners" },
  { id: "orchard", name: "Orchard", plan: "PRO", bestFor: "Farm to table" },
  { id: "bakehouse", name: "Bakehouse", plan: "PRO", bestFor: "Bakeries, cafés" },
  { id: "pop", name: "Pop", plan: "PRO", bestFor: "Desserts, bubble tea, burgers" },
  { id: "ticket", name: "Ticket", plan: "PRO", bestFor: "Noodle and ramen counters" },
] as const;

export type TemplateId = (typeof STOREFRONT_TEMPLATES)[number]["id"];
export const DEFAULT_TEMPLATE: TemplateId = "bistro";

/** Copy of the ids in lib/themes.ts (a test keeps them equal). */
export const CLASSIC_PALETTES = ["tomato", "olive", "harbour", "plum", "noir"] as const;
/** storefrontTheme value meaning "use the template's own colours". */
export const TEMPLATE_COLOURS = "template";

export const isTemplateId = (v: unknown): v is TemplateId => STOREFRONT_TEMPLATES.some((t) => t.id === v);
export const templateOf = (v: unknown): TemplateId => (isTemplateId(v) ? v : DEFAULT_TEMPLATE);
export const isFreeTemplate = (id: TemplateId) => STOREFRONT_TEMPLATES.find((t) => t.id === id)?.plan === "FREE";

/** The palette id carrying a template's own colours. Bistro's are today's tomato. */
export const ownPalette = (id: TemplateId) => (id === "bistro" ? "tomato" : `t-${id}`);

export const SECTION_IDS = ["favourites", "menu", "gallery", "story", "reviews", "visit"] as const;
export type SectionId = (typeof SECTION_IDS)[number];
export const LOCKED_SECTIONS: readonly SectionId[] = ["menu", "visit"];
export type SectionState = { id: SectionId; hidden: boolean }[];

const isSectionId = (v: unknown): v is SectionId => SECTION_IDS.includes(v as SectionId);

/** Stored order wins; unknown ids dropped, first duplicate kept, missing ids added visible, locked never hidden. */
export function sectionsOf(v: unknown): SectionState {
  const out: SectionState = [];
  for (const raw of Array.isArray(v) ? v : []) {
    const id = (raw as { id?: unknown } | null)?.id;
    if (!isSectionId(id) || out.some((s) => s.id === id)) continue;
    out.push({ id, hidden: !LOCKED_SECTIONS.includes(id) && (raw as { hidden?: unknown }).hidden === true });
  }
  for (const id of SECTION_IDS) if (!out.some((s) => s.id === id)) out.push({ id, hidden: false });
  return out;
}

export function visibleSections(
  state: SectionState,
  data: { favourites: number; gallery: number; story: boolean; reviews: number },
): Set<SectionId> {
  const has: Record<SectionId, boolean> = {
    favourites: data.favourites > 0,
    menu: true,
    gallery: data.gallery > 0,
    story: data.story,
    reviews: data.reviews > 0,
    visit: true,
  };
  return new Set(state.filter((s) => !s.hidden && has[s.id]).map((s) => s.id));
}

export const HEADLINE_MAX = 60;

export function headlineOf(v: unknown, name: string | null): string {
  const h = typeof v === "string" ? v.trim() : "";
  return h || name?.trim() || "Our kitchen";
}

type Clean = { ok: true; value: string | null } | { ok: false; error: string };

export function cleanHeadline(v: unknown): Clean {
  const h = typeof v === "string" ? v.trim() : "";
  if (!h) return { ok: true, value: null };
  if (h.length > HEADLINE_MAX) return { ok: false, error: `Keep the headline to ${HEADLINE_MAX} characters.` };
  return { ok: true, value: h };
}

export function cleanHeroUrl(v: unknown): Clean {
  const u = typeof v === "string" ? v.trim() : "";
  if (!u) return { ok: true, value: null };
  try {
    const url = new URL(u);
    if (url.protocol === "https:" && url.hostname === "res.cloudinary.com") return { ok: true, value: url.toString() };
  } catch {}
  return { ok: false, error: "Upload the photo here so it can be shown." };
}

/**
 * The look guests get. Free: a free template in its own colours (a saved Pro template shows Bistro).
 * Pro: the saved template, in its own colours or a classic palette. A preview (owner only) wins.
 */
export function resolveLook(
  b: { storefrontTemplate: unknown; storefrontTheme: unknown },
  canThemes: boolean,
  preview?: TemplateId | null,
): { template: TemplateId; palette: string } {
  if (preview) return { template: preview, palette: ownPalette(preview) };
  const saved = templateOf(b.storefrontTemplate);
  const template = canThemes || isFreeTemplate(saved) ? saved : DEFAULT_TEMPLATE;
  const classic = CLASSIC_PALETTES.find((p) => p === b.storefrontTheme);
  const palette = canThemes && classic ? classic : ownPalette(template);
  return { template, palette };
}

export const PREVIEW_COOKIE = "restura-preview";

export function previewFrom(cookie: string | undefined, businessId: string, canManage: boolean): TemplateId | null {
  if (!cookie || !canManage) return null;
  const [id, t] = cookie.split(":");
  return id === businessId && isTemplateId(t) ? t : null;
}
