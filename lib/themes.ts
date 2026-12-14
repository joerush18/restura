/**
 * Owner-selectable color themes. The colors themselves live in app/globals.css
 * ([data-accent] / [data-palette] blocks, generated and contrast-checked); this
 * file is the list of valid ids, used to validate saves and to build the picker.
 */

export const DASHBOARD_ACCENTS = [
  { id: "emerald", name: "Emerald" },
  { id: "indigo", name: "Indigo" },
  { id: "ocean", name: "Ocean" },
  { id: "violet", name: "Violet" },
  { id: "rose", name: "Rose" },
  { id: "amber", name: "Amber" },
  { id: "graphite", name: "Graphite" },
] as const;

export const STOREFRONT_PALETTES = [
  { id: "tomato", name: "Tomato & paper", mood: "Warm, classic bistro" },
  { id: "olive", name: "Olive grove", mood: "Earthy, Mediterranean" },
  { id: "harbour", name: "Harbour blue", mood: "Fresh, coastal" },
  { id: "plum", name: "Plum & honey", mood: "Rich, evening dining" },
  { id: "noir", name: "Noir & brass", mood: "Monochrome, fine dining" },
] as const;

export type DashboardAccent = (typeof DASHBOARD_ACCENTS)[number]["id"];
export type StorefrontPalette = (typeof STOREFRONT_PALETTES)[number]["id"];

export const DEFAULT_ACCENT: DashboardAccent = "emerald";
export const DEFAULT_PALETTE: StorefrontPalette = "tomato";

export const isDashboardAccent = (v: unknown): v is DashboardAccent =>
  DASHBOARD_ACCENTS.some((a) => a.id === v);
export const isStorefrontPalette = (v: unknown): v is StorefrontPalette =>
  STOREFRONT_PALETTES.some((p) => p.id === v);

/** Unknown or missing values (old rows, renamed presets) fall back to the defaults. */
export const accentOf = (v: unknown): DashboardAccent => (isDashboardAccent(v) ? v : DEFAULT_ACCENT);
export const paletteOf = (v: unknown): StorefrontPalette => (isStorefrontPalette(v) ? v : DEFAULT_PALETTE);
