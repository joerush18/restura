/**
 * The owner's deal form: checking and tidying what they typed, the status chip and the
 * one-line rules summary. Pure (no imports) so it is tested with node --test.
 */

type Kind = "PERCENT" | "AMOUNT" | "FREE_DELIVERY" | "BUY_X_GET_Y";
type OrderType = "DINE_IN" | "TAKEAWAY" | "DELIVERY";

export type DealInput = {
  name: string;
  kind: Kind;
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
  /** ISO strings from the form. */
  startsAt: string | null;
  endsAt: string | null;
  days: number[];
  startMinute: number | null;
  endMinute: number | null;
  maxUses: number | null;
  perGuest: number | null;
};

export type CleanDeal = Omit<DealInput, "startsAt" | "endsAt" | "orderTypes"> & {
  startsAt: Date | null;
  endsAt: Date | null;
  orderTypes: OrderType[];
};

const TYPES: OrderType[] = ["DINE_IN", "TAKEAWAY", "DELIVERY"];
const KINDS: Kind[] = ["PERCENT", "AMOUNT", "FREE_DELIVERY", "BUY_X_GET_Y"];
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
const int = (v: unknown) => {
  const n = num(v);
  return n === null ? null : Math.round(n);
};
const date = (v: unknown) => {
  if (typeof v !== "string" || !v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? undefined : d;
};

/** Check and tidy a deal from the form. valid = this restaurant's dish and category ids. */
export function cleanDealInput(raw: DealInput, valid: { menuIds: string[]; categoryIds: string[] }): { ok: true; data: CleanDeal } | { ok: false; error: string } {
  const fail = (error: string) => ({ ok: false as const, error });
  const name = String(raw.name ?? "").trim().slice(0, 80);
  if (!name) return fail("Give the deal a name");
  const kind = KINDS.includes(raw.kind) ? raw.kind : null;
  if (!kind) return fail("Pick what the deal gives");
  const keep = (list: unknown, allowed: string[]) => (Array.isArray(list) ? Array.from(new Set(list.filter((x) => allowed.includes(x as string)))) as string[] : []);

  let value = num(raw.value) ?? 0;
  if (kind === "PERCENT" && (value < 1 || value > 100)) return fail("Percent off must be between 1 and 100");
  if (kind === "AMOUNT" && !(value > 0)) return fail("Amount off must be more than 0");
  if (kind === "AMOUNT") value = Math.round(value * 100) / 100;
  if (kind === "FREE_DELIVERY" || kind === "BUY_X_GET_Y") value = 0;

  // Buy-X-get-Y is always about dishes; free delivery is always the whole order.
  const scope = kind === "BUY_X_GET_Y" ? "DISHES" : kind === "FREE_DELIVERY" ? "ORDER" : raw.scope === "DISHES" ? "DISHES" : "ORDER";
  const menuIds = scope === "DISHES" ? keep(raw.menuIds, valid.menuIds) : [];
  const categoryIds = scope === "DISHES" ? keep(raw.categoryIds, valid.categoryIds) : [];
  if (scope === "DISHES" && !menuIds.length && !categoryIds.length) return fail("Pick at least one dish or category");

  let buyQty = null, getQty = null, getPercent = null, maxPerOrder = null;
  let getMenuIds: string[] = [], getCategoryIds: string[] = [];
  if (kind === "BUY_X_GET_Y") {
    buyQty = int(raw.buyQty);
    getQty = int(raw.getQty);
    if (!buyQty || !getQty || buyQty < 1 || getQty < 1 || buyQty > 20 || getQty > 20) return fail("Buy and get amounts must be between 1 and 20");
    getPercent = int(raw.getPercent) ?? 100;
    if (getPercent < 1 || getPercent > 100) return fail("The get discount must be between 1 and 100%");
    getMenuIds = keep(raw.getMenuIds, valid.menuIds);
    getCategoryIds = keep(raw.getCategoryIds, valid.categoryIds);
    maxPerOrder = int(raw.maxPerOrder);
    if (maxPerOrder !== null && maxPerOrder < 1) maxPerOrder = null;
  }

  let code: string | null = null;
  if (typeof raw.code === "string" && raw.code.trim()) {
    code = raw.code.trim().toUpperCase();
    if (!/^[A-Z0-9-]{3,20}$/.test(code)) return fail("Codes use 3–20 letters, numbers or dashes");
  }

  const startsAt = date(raw.startsAt);
  const endsAt = date(raw.endsAt);
  if (startsAt === undefined || endsAt === undefined) return fail("That date doesn't look right");
  if (startsAt && endsAt && endsAt <= startsAt) return fail("The end must be after the start");

  const days = Array.isArray(raw.days) ? Array.from(new Set(raw.days.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))).sort() : [];
  const startMinute = int(raw.startMinute);
  const endMinute = int(raw.endMinute);
  if ((startMinute === null) !== (endMinute === null)) return fail("Set both a start and an end time");
  for (const m of [startMinute, endMinute]) if (m !== null && (m < 0 || m > 1439)) return fail("That time doesn't look right");

  const orderTypes = kind === "FREE_DELIVERY" ? (["DELIVERY"] as OrderType[]) : (keep(raw.orderTypes, TYPES) as OrderType[]);
  const minSubtotal = num(raw.minSubtotal);
  if (minSubtotal !== null && minSubtotal < 0) return fail("Minimum spend can't be negative");
  const maxUses = int(raw.maxUses);
  if (maxUses !== null && maxUses < 1) return fail("Total uses must be at least 1");
  const perGuest = int(raw.perGuest);
  if (perGuest !== null && perGuest < 1) return fail("Uses per guest must be at least 1");

  return {
    ok: true,
    data: {
      name, kind, value, scope, menuIds, categoryIds, buyQty, getQty, getPercent, getMenuIds, getCategoryIds, maxPerOrder,
      code, membersOnly: !!raw.membersOnly, minSubtotal: minSubtotal || null, orderTypes, startsAt, endsAt, days,
      startMinute, endMinute, maxUses, perGuest,
    },
  };
}

export type DealStatus = "Live" | "Scheduled" | "Ended" | "Paused";

export function dealStatus(d: { isActive: boolean; startsAt: Date | null; endsAt: Date | null; maxUses: number | null; uses: number }, now: Date): DealStatus {
  if (!d.isActive) return "Paused";
  if ((d.endsAt && d.endsAt <= now) || (d.maxUses != null && d.uses >= d.maxUses)) return "Ended";
  if (d.startsAt && d.startsAt > now) return "Scheduled";
  return "Live";
}

const DAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const TYPE_LABEL: Record<string, string> = { DINE_IN: "Dine-in", TAKEAWAY: "Pickup", DELIVERY: "Delivery" };
export const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

/** "On Momo · Delivery only · Spend $25+ · Weekdays · 12:00–15:00 · First 100 orders · Once per guest" */
export function ruleSummary(
  d: { scope: string; menuIds: string[]; categoryIds: string[]; minSubtotal: number | null; orderTypes: string[]; days: number[]; startMinute: number | null; endMinute: number | null; endsAt: Date | null; maxUses: number | null; perGuest: number | null; kind: string; membersOnly?: boolean },
  names: Record<string, string>,
): string {
  const parts: string[] = d.membersOnly ? ["Club members"] : [];
  if (d.scope === "DISHES") {
    const all = [...d.menuIds, ...d.categoryIds].map((id) => names[id]).filter(Boolean);
    parts.push(all.length ? `On ${all.slice(0, 2).join(", ")}${all.length > 2 ? ` +${all.length - 2}` : ""}` : "On chosen dishes");
  } else if (d.kind !== "FREE_DELIVERY") parts.push("Whole order");
  if (d.orderTypes.length && d.orderTypes.length < 3) parts.push(`${d.orderTypes.map((t) => TYPE_LABEL[t] ?? t).join(" and ")} only`);
  if (d.minSubtotal) parts.push(`Spend $${Number.isInteger(d.minSubtotal) ? d.minSubtotal : d.minSubtotal.toFixed(2)}+`);
  const ds = [...d.days].sort().join();
  const timed = d.days.length && d.days.length < 7;
  if (timed) parts.push(ds === "1,2,3,4,5" ? "Weekdays" : ds === "0,6" ? "Weekends" : d.days.map((x) => DAY[x]).join(", "));
  if (d.startMinute != null && d.endMinute != null) parts.push(`${hhmm(d.startMinute)}–${hhmm(d.endMinute)}`);
  if (d.endsAt) parts.push(`Until ${d.endsAt.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })}`);
  if (!timed && d.startMinute == null && !d.endsAt) parts.push("Any time");
  if (d.maxUses) parts.push(d.maxUses === 1 ? "First order only" : `First ${d.maxUses} orders`);
  if (d.perGuest) parts.push(d.perGuest === 1 ? "Once per guest" : `${d.perGuest} times per guest`);
  return parts.join(" · ");
}

/** "Weekdays 12:00–15:00", "Weekends", "Daily 17:00–19:00"; null when it runs any time. */
export function scheduleText(d: { days: number[]; startMinute: number | null; endMinute: number | null }): string | null {
  const ds = [...d.days].sort().join();
  const dayText = !d.days.length || d.days.length >= 7 ? null : ds === "1,2,3,4,5" ? "Weekdays" : ds === "0,6" ? "Weekends" : d.days.map((x) => DAY[x]).join(", ");
  const time = d.startMinute != null && d.endMinute != null ? `${hhmm(d.startMinute)}–${hhmm(d.endMinute)}` : null;
  if (!dayText && !time) return null;
  return [dayText ?? "Daily", time].filter(Boolean).join(" ");
}
