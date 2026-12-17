/**
 * Deal rules: who gets which discount, and how much. Pure (no imports) so it is tested
 * with node --test and shared by the quote endpoint and order creation.
 * Spec: docs/superpowers/specs/2026-12-16-deals-and-club-design.md §1–§1b.
 */

export type DealKind = "PERCENT" | "AMOUNT" | "FREE_DELIVERY" | "BUY_X_GET_Y";
export type OrderType = "DINE_IN" | "TAKEAWAY" | "DELIVERY";

export type DealRule = {
  id: string;
  name: string;
  kind: DealKind;
  value: number;
  scope: "ORDER" | "DISHES";
  menuIds: string[];
  categoryIds: string[];
  buyQty: number | null;
  getQty: number | null;
  getPercent: number | null;
  getMenuIds: string[];
  getCategoryIds: string[];
  maxPerOrder: number | null;
  code: string | null;
  membersOnly: boolean;
  minSubtotal: number | null;
  orderTypes: string[];
  startsAt: Date | null;
  endsAt: Date | null;
  days: number[];
  startMinute: number | null;
  endMinute: number | null;
  maxUses: number | null;
  perGuest: number | null;
  uses: number;
  isActive: boolean;
};

/** One basket line. unitPrice includes option extras (what the guest pays per item). */
export type QuoteLine = { menuId: string; categoryIds: string[]; unitPrice: number; quantity: number };

export type QuoteCtx = {
  orderType: OrderType;
  subtotal: number;
  deliveryFee: number;
  isMember: boolean;
  /** Earlier non-cancelled orders by this guest that used this deal. */
  guestUses: number;
  now: Date;
  timeZone: string | null;
};

export type Check = { ok: true; amount: number } | { ok: false; reason: string; nudge?: string };

const cents = (n: number) => Math.round(n * 100) / 100;
const money = (n: number) => `$${n.toFixed(2)}`;
const shortMoney = (n: number) => (Number.isInteger(n) ? `$${n}` : money(n));

export const REASONS = {
  invalid: "This code isn't valid",
  ended: "This code has ended",
  notNow: "This code isn't on right now",
  used: "You've already used this code",
  members: "Members only: join the club to use it",
} as const;

const TYPE_LABEL: Record<OrderType, string> = { DINE_IN: "dine-in", TAKEAWAY: "pickup", DELIVERY: "delivery" };

/** "welcome10 " → "WELCOME10". Letters, digits and dashes, 3–20 long; anything else is null. */
export function normalizeCode(raw: string | null | undefined): string | null {
  const c = (raw ?? "").trim().toUpperCase();
  return /^[A-Z0-9-]{3,20}$/.test(c) ? c : null;
}

/** Day of week (0 = Sunday) and minutes since midnight in a time zone; UTC if the zone is unknown. */
export function localParts(now: Date, tz: string | null): { day: number; minute: number } {
  const read = (timeZone: string) => {
    const parts = new Intl.DateTimeFormat("en-US", { timeZone, weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now);
    const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
    const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
    return { day, minute: (Number(get("hour")) % 24) * 60 + Number(get("minute")) };
  };
  try {
    return read(tz || "UTC");
  } catch {
    return read("UTC");
  }
}

/** On its days and inside its time window? A window like 22:00–02:00 runs past midnight. */
function onSchedule(d: DealRule, now: Date, tz: string | null): boolean {
  const local = localParts(now, tz);
  const minute = local.minute;
  let day = local.day;
  if (d.startMinute != null && d.endMinute != null && d.startMinute !== d.endMinute) {
    const s = d.startMinute;
    const e = d.endMinute;
    if (s < e) {
      if (minute < s || minute >= e) return false;
    } else {
      if (minute < s && minute >= e) return false;
      if (minute < e) day = (day + 6) % 7; // after midnight: still the evening that started yesterday
    }
  }
  return !d.days.length || d.days.includes(day);
}

/** On right now (dates, use limit, days and hours), ignoring anything about a basket. For the website. */
export function isLiveNow(d: DealRule, now: Date, tz: string | null): boolean {
  if (!d.isActive) return false;
  if (d.startsAt && d.startsAt.getTime() > now.getTime()) return false;
  if (d.endsAt && d.endsAt.getTime() <= now.getTime()) return false;
  if (d.maxUses != null && d.uses >= d.maxUses) return false;
  return onSchedule(d, now, tz);
}

export function matches(line: { menuId: string; categoryIds: string[] }, menuIds: string[], categoryIds: string[]): boolean {
  return menuIds.includes(line.menuId) || line.categoryIds.some((c) => categoryIds.includes(c));
}

const getText = (d: DealRule) => {
  const y = d.getQty ?? 1;
  return (d.getPercent ?? 100) >= 100 ? `get ${y} free` : `get ${y} ${d.getPercent}% off`;
};

/** The guest-facing short text: "20% off", "$2 off", "Free delivery", "Buy 2 get 1 free". */
export function badgeText(d: Pick<DealRule, "kind" | "value" | "buyQty" | "getQty" | "getPercent">): string {
  if (d.kind === "PERCENT") return `${d.value}% off`;
  if (d.kind === "AMOUNT") return `${shortMoney(d.value)} off`;
  if (d.kind === "FREE_DELIVERY") return "Free delivery";
  return `Buy ${d.buyQty ?? 1} ${getText(d as DealRule)}`;
}

const sameSet = (d: DealRule) => !d.getMenuIds.length && !d.getCategoryIds.length;

/** Buy-X-get-Y: total off, always on the cheapest items (spec §1a). */
function buyXGetY(d: DealRule, lines: QuoteLine[]): number {
  const x = Math.max(1, d.buyQty ?? 1);
  const y = Math.max(1, d.getQty ?? 1);
  const pct = Math.min(100, Math.max(0, d.getPercent ?? 100)) / 100;
  const units: { price: number; buy: boolean; get: boolean }[] = [];
  for (const l of lines) {
    const buy = matches(l, d.menuIds, d.categoryIds);
    const get = sameSet(d) ? buy : matches(l, d.getMenuIds, d.getCategoryIds);
    for (let i = 0; i < l.quantity; i++) units.push({ price: l.unitPrice, buy, get });
  }
  let free: number[] = [];
  if (sameSet(d)) {
    const arr = units.filter((u) => u.buy).map((u) => u.price).sort((a, b) => b - a);
    let groups = Math.floor(arr.length / (x + y));
    if (d.maxPerOrder != null) groups = Math.min(groups, d.maxPerOrder);
    for (let g = 0; g < groups; g++) free.push(...arr.slice(g * (x + y) + x, (g + 1) * (x + y)));
  } else {
    const buys = units.filter((u) => u.buy).length; // an item in both lists is a buy item first
    let rewards = Math.floor(buys / x);
    if (d.maxPerOrder != null) rewards = Math.min(rewards, d.maxPerOrder);
    free = units.filter((u) => u.get && !u.buy).map((u) => u.price).sort((a, b) => a - b).slice(0, rewards * y);
  }
  return free.reduce((s, p) => s + p * pct, 0);
}

/** How much this deal takes off (0 = doesn't apply yet). Never more than the food subtotal, or the fee for free delivery. */
export function discountAmount(d: DealRule, lines: QuoteLine[], ctx: QuoteCtx): number {
  let off = 0;
  if (d.kind === "FREE_DELIVERY") return ctx.orderType === "DELIVERY" ? cents(ctx.deliveryFee) : 0;
  if (d.kind === "BUY_X_GET_Y") off = buyXGetY(d, lines);
  else if (d.scope === "DISHES") {
    const hit = lines.filter((l) => matches(l, d.menuIds, d.categoryIds));
    off =
      d.kind === "PERCENT"
        ? hit.reduce((s, l) => s + l.unitPrice * l.quantity, 0) * (d.value / 100)
        : hit.reduce((s, l) => s + Math.min(d.value, l.unitPrice) * l.quantity, 0);
  } else off = d.kind === "PERCENT" ? ctx.subtotal * (d.value / 100) : d.value;
  return cents(Math.max(0, Math.min(off, ctx.subtotal)));
}

function typesText(types: string[]) {
  return types.map((t) => TYPE_LABEL[t as OrderType] ?? t).join(" and ");
}

function bxgyNudge(d: DealRule, lines: QuoteLine[], names: Record<string, string>): string | undefined {
  const x = Math.max(1, d.buyQty ?? 1);
  const y = Math.max(1, d.getQty ?? 1);
  const name = (ids: string[], cats: string[], n: number) =>
    ids.length === 1 && !cats.length && names[ids[0]] ? names[ids[0]] : n === 1 ? "item" : "items";
  const count = (ids: string[], cats: string[]) => lines.filter((l) => matches(l, ids, cats)).reduce((s, l) => s + l.quantity, 0);
  const buys = count(d.menuIds, d.categoryIds);
  if (!buys) return undefined;
  if (sameSet(d)) {
    const need = x + y - buys;
    return need > 0 ? `Add ${need} more ${name(d.menuIds, d.categoryIds, need)} to ${getText(d)}` : undefined;
  }
  if (buys < x) return `Add ${x - buys} more ${name(d.menuIds, d.categoryIds, x - buys)} to ${getText(d)}`;
  return `Add ${y} ${name(d.getMenuIds, d.getCategoryIds, y)} to ${getText(d)}`;
}

/**
 * Can this order use this deal right now, and for how much? Checks in a fixed order so the
 * guest sees the most useful reason. names: dish id → name, for the nudge text.
 */
export function checkDeal(d: DealRule, lines: QuoteLine[], ctx: QuoteCtx, names: Record<string, string> = {}): Check {
  const now = ctx.now.getTime();
  if (!d.isActive) return { ok: false, reason: REASONS.invalid };
  if (d.startsAt && d.startsAt.getTime() > now) return { ok: false, reason: REASONS.invalid };
  if (d.endsAt && d.endsAt.getTime() <= now) return { ok: false, reason: REASONS.ended };
  if (d.maxUses != null && d.uses >= d.maxUses) return { ok: false, reason: REASONS.ended };
  if (!onSchedule(d, ctx.now, ctx.timeZone)) return { ok: false, reason: REASONS.notNow };
  const types = d.kind === "FREE_DELIVERY" ? ["DELIVERY"] : d.orderTypes;
  if (types.length && !types.includes(ctx.orderType)) return { ok: false, reason: `This code is for ${typesText(types)} orders` };
  if (d.membersOnly && !ctx.isMember) return { ok: false, reason: REASONS.members };
  if (d.perGuest != null && ctx.guestUses >= d.perGuest) return { ok: false, reason: REASONS.used };
  if (d.minSubtotal != null && ctx.subtotal < d.minSubtotal) {
    const more = money(d.minSubtotal - ctx.subtotal);
    return { ok: false, reason: `Spend ${more} more to use this code`, nudge: `Spend ${more} more to use this deal` };
  }
  const amount = discountAmount(d, lines, ctx);
  if (amount > 0) return { ok: true, amount };
  if (d.kind === "BUY_X_GET_Y") {
    const nudge = bxgyNudge(d, lines, names);
    return { ok: false, reason: nudge ? `${nudge} with this code` : "This code is for dishes not in your basket", nudge };
  }
  return { ok: false, reason: "This code is for dishes not in your basket" };
}

/** The candidate worth the most; on a tie the first one (automatic deals come before the guest's code). */
export function pickBest<T extends { amount: number }>(cands: T[]): T | null {
  let best: T | null = null;
  for (const c of cands) if (c.amount > 0 && (!best || c.amount > best.amount)) best = c;
  return best;
}

/** What the guest pays. The discount was already capped by discountAmount. */
export function orderTotal(subtotal: number, discount: number, fee: number): number {
  return cents(Math.max(0, subtotal + fee - discount));
}

export type BillDealOption = { dealId: string; label: string; amount: number; isCode: boolean };

/**
 * The deals a dine-in bill can use when it's paid, best first: every automatic deal that applies,
 * plus the typed code's deal. No guest details at the table, so per-guest limits don't apply.
 */
export function dealsForBill(
  deals: DealRule[],
  lines: QuoteLine[],
  at: { subtotal: number; now: Date; timeZone: string | null },
  code: string | null,
  names: Record<string, string> = {}
): { options: BillDealOption[]; codeMessage: string | null } {
  const ctx: QuoteCtx = { orderType: "DINE_IN", subtotal: at.subtotal, deliveryFee: 0, isMember: false, guestUses: 0, now: at.now, timeZone: at.timeZone };
  const options: BillDealOption[] = [];
  for (const d of deals.filter((x) => !x.code && !x.membersOnly)) {
    const r = checkDeal(d, lines, ctx, names);
    if (r.ok && r.amount > 0) options.push({ dealId: d.id, label: d.name, amount: r.amount, isCode: false });
  }
  let codeMessage: string | null = null;
  if (code?.trim()) {
    const c = normalizeCode(code);
    const coded = c ? deals.find((d) => d.code === c) : undefined;
    if (!coded) codeMessage = REASONS.invalid;
    else {
      const r = checkDeal(coded, lines, ctx, names);
      if (r.ok && r.amount > 0) options.push({ dealId: coded.id, label: coded.code!, amount: r.amount, isCode: true });
      else codeMessage = r.ok ? REASONS.invalid : r.reason;
    }
  }
  return { options: options.sort((a, b) => b.amount - a.amount), codeMessage };
}
