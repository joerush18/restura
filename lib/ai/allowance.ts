// Who may use an AI feature right now. Pure (no imports) so it runs under node --test.

export type AiFeature = "menu-import";

/** Pro's monthly allowance, in AI actions. */
export const AI_MONTHLY = 200;
/** What one use of each feature counts against the allowance. */
export const COST: Record<AiFeature, number> = { "menu-import": 5 };

type Standing = { tier: "FREE" | "PRO" | "PRO_GRACE"; feature: AiFeature; usedThisMonth: number; freeImportUsed: boolean };

/** Free gets one menu import ever; Pro (and Pro in grace) gets AI_MONTHLY actions a month. */
export function canUseAi(x: Standing): { ok: true; free: boolean } | { ok: false; reason: "free-used" | "pro-only" | "monthly-cap" } {
  if (x.tier === "FREE") {
    if (x.feature !== "menu-import") return { ok: false, reason: "pro-only" };
    return x.freeImportUsed ? { ok: false, reason: "free-used" } : { ok: true, free: true };
  }
  return x.usedThisMonth + COST[x.feature] <= AI_MONTHLY ? { ok: true, free: false } : { ok: false, reason: "monthly-cap" };
}

/** The allowance starts again on the 1st of next month (UTC). */
export function nextReset(now: Date): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** What the owner is told when the allowance says no. */
export function allowanceMessage(reason: "free-used" | "pro-only" | "monthly-cap", now: Date): string {
  if (reason !== "monthly-cap") return "Your free import is used. Pro includes imports every month.";
  const r = nextReset(now);
  return `You've used this month's AI allowance. It resets on ${r.getUTCDate()} ${MONTHS[r.getUTCMonth()]}.`;
}

/** The owner's view of the allowance, for the plan page. */
export function aiUsageLine(x: Omit<Standing, "feature">, now: Date): string {
  const per = COST["menu-import"];
  const total = Math.floor(AI_MONTHLY / per);
  if (x.tier === "FREE") return x.freeImportUsed ? `Menu import: your free import is used. Pro includes ${total} a month.` : "Menu import: your 1 free import is ready to use.";
  const used = Math.floor(x.usedThisMonth / per);
  const r = nextReset(now);
  return `Menu imports: ${used} used this month, ${Math.max(0, total - used)} left. Resets ${r.getUTCDate()} ${MONTHS[r.getUTCMonth()]}.`;
}
