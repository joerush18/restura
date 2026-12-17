// Drag-to-resize rules for the dashboard sidebar. Pure (no imports) so it runs under node --test.

export const SIDEBAR_PX = {
  default: 256,
  min: 208, // narrower cuts off menu names
  max: 400, // wider squeezes the page
  collapseBelow: 150, // drag in past this and it folds to the icon strip
  step: 16, // arrow-key nudge
};
export const SIDEBAR_WIDTH_KEY = "restura:sidebar-width";

const clamp = (px: number) => Math.round(Math.min(SIDEBAR_PX.max, Math.max(SIDEBAR_PX.min, px)));

/** Where the sidebar should end up with its edge at `px` from the left. */
export function resizeTo(px: number): { collapse: boolean; width: number } {
  if (px < SIDEBAR_PX.collapseBelow) return { collapse: true, width: clamp(px) };
  return { collapse: false, width: clamp(px) };
}

/** Width saved in localStorage, made safe. */
export function savedWidth(raw: string | null): number {
  const n = Number(raw);
  return raw && Number.isFinite(n) ? clamp(n) : SIDEBAR_PX.default;
}
