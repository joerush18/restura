/** Loyalty stamps, counted from delivered orders (never stored). Pure (no imports) so it runs under node --test. */

export function stampsFor(delivered: number, every: number) {
  const stamps = delivered % every;
  return { stamps, every, toGo: every - stamps };
}

/** The milestone number (1, 2, …) when going from prev to count delivered orders crosses one, else null. */
export function newMilestone(prev: number, count: number, every: number): number | null {
  const m = Math.floor(count / every);
  return m > Math.floor(prev / every) && m > 0 ? m : null;
}
