import { Prisma } from "@prisma/client";
import prismadb from "@restura/lib/prismadb";
import { can } from "@restura/lib/plans/features";
import { DELIVERY_FEE } from "@restura/lib/orders/price";
import { badgeText, checkDeal, isLiveNow, normalizeCode, orderTotal, pickBest, REASONS, type DealRule, type OrderType } from "@restura/lib/deals/rules";
import { scheduleText } from "@restura/lib/deals/input";
import { priceOrderItems, type BasketItem, type PricedBasket } from "@restura/services/pricing.service";
import { randomBytes } from "crypto";
import { codePrefix, makeCode } from "@restura/lib/deals/codes";

type Db = Prisma.TransactionClient | typeof prismadb;

export type QuoteInput = {
  orderType: OrderType;
  items: BasketItem[];
  code?: string | null;
  email?: string | null;
  phone?: string | null;
  /** The signed-in club member's email, from the verified cookie (set by the route, never from the request body). */
  memberEmail?: string | null;
};

export type Discount = {
  discount: number;
  label: string | null;
  dealId: string | null;
  rewardCodeId: string | null;
  /** none = no code typed; better = the code worked but an automatic deal was worth more. */
  codeStatus: "none" | "applied" | "better" | "invalid";
  codeMessage: string | null;
  nudges: string[];
};

export type Quote = Discount & { subtotal: number; deliveryCharge: number; total: number };

const REWARD_LABEL: Record<string, string> = {
  COME_BACK: "Come-back reward",
  WELCOME: "Welcome reward",
  BIRTHDAY: "Birthday treat",
  LOYALTY: "Loyalty reward",
};

const NONE: Discount = { discount: 0, label: null, dealId: null, rewardCodeId: null, codeStatus: "none", codeMessage: null, nudges: [] };

type Biz = { id: string; plan: string; planUntil: Date | null; timeZone: string | null };

/** A personal code behaves like a whole-order deal for one email. */
function rewardAsRule(r: { id: string; kind: DealRule["kind"]; value: number; minSubtotal: number | null; expiresAt: Date }): DealRule {
  return {
    id: r.id, name: "", kind: r.kind, value: r.value, scope: "ORDER", menuIds: [], categoryIds: [],
    buyQty: null, getQty: null, getPercent: null, getMenuIds: [], getCategoryIds: [], maxPerOrder: null,
    code: null, membersOnly: false, minSubtotal: r.minSubtotal, orderTypes: [], startsAt: null, endsAt: r.expiresAt,
    days: [], startMinute: null, endMinute: null, maxUses: null, perGuest: null, uses: 0, isActive: true,
  };
}

async function guestUses(db: Db, businessId: string, dealId: string, email?: string | null, phone?: string | null) {
  const e = email?.trim();
  const p = phone?.trim();
  if (!e && !p) return 0;
  // shortcut: matches email (any case), or the phone exactly when there's no email; digits-only phone matching when guests start skipping email
  return db.order.count({
    where: {
      businessId,
      dealId,
      // AWAITING_PAYMENT counts on purpose: one guest can't open two checkouts with a once-only deal.
      status: { not: "CANCELLED" },
      ...(e ? { customerEmail: { equals: e, mode: "insensitive" } } : { customerPhone: p }),
    },
  });
}

/**
 * The single best discount for a priced basket (spec §1). skip: candidate ids that just
 * failed to claim (sold out between quote and order), so the next best one is tried.
 */
export async function discountFor(business: Biz, priced: PricedBasket, input: QuoteInput, db: Db = prismadb, skip: Set<string> = new Set()): Promise<Discount> {
  const code = input.code?.trim() ? normalizeCode(input.code) : null;
  const typed = !!input.code?.trim();
  const now = new Date();
  if (!can(business, "deals", now)) {
    return typed ? { ...NONE, codeStatus: "invalid", codeMessage: REASONS.invalid } : NONE;
  }
  const fee = input.orderType === "DELIVERY" ? DELIVERY_FEE : 0;
  // A member only when the checkout email is the signed-in member's own (members-only deals, spec §3).
  const isMember = !!input.memberEmail && input.memberEmail === input.email?.trim().toLowerCase();
  const base = { orderType: input.orderType, subtotal: priced.dealSubtotal, deliveryFee: fee, isMember, now, timeZone: business.timeZone };

  const deals = await db.deal.findMany({ where: { businessId: business.id, isActive: true, OR: [{ code: null }, ...(code ? [{ code }] : [])] } });
  const cands: { id: string; label: string; amount: number; dealId: string | null; rewardCodeId: string | null; isCode: boolean }[] = [];
  const nudges: string[] = [];

  for (const d of deals.filter((d) => !d.code && !skip.has(d.id))) {
    const uses = d.perGuest != null ? await guestUses(db, business.id, d.id, input.email, input.phone) : 0;
    const r = checkDeal(d, priced.quoteLines, { ...base, guestUses: uses }, priced.names);
    if (r.ok) cands.push({ id: d.id, label: d.name, amount: r.amount, dealId: d.id, rewardCodeId: null, isCode: false });
    else if (r.nudge && !d.membersOnly) nudges.push(r.nudge);
  }

  let codeStatus: Discount["codeStatus"] = "none";
  let codeMessage: string | null = null;
  if (typed) {
    const coded = code ? deals.find((d) => d.code === code) : undefined;
    if (coded && !skip.has(coded.id)) {
      const uses = coded.perGuest != null ? await guestUses(db, business.id, coded.id, input.email, input.phone) : 0;
      const r = checkDeal(coded, priced.quoteLines, { ...base, guestUses: uses }, priced.names);
      if (r.ok) cands.push({ id: coded.id, label: coded.code!, amount: r.amount, dealId: coded.id, rewardCodeId: null, isCode: true });
      else [codeStatus, codeMessage] = ["invalid", r.reason];
    } else if (code && !coded) {
      const reward = await db.rewardCode.findFirst({ where: { businessId: business.id, code, usedAt: null } });
      const email = input.email?.trim().toLowerCase();
      if (!reward || skip.has(reward.id)) [codeStatus, codeMessage] = ["invalid", REASONS.invalid];
      else if (!email) [codeStatus, codeMessage] = ["invalid", "Enter the email this code was sent to"];
      else if (reward.email.toLowerCase() !== email) [codeStatus, codeMessage] = ["invalid", "This code is for a different email address"];
      else {
        const r = checkDeal(rewardAsRule(reward), priced.quoteLines, { ...base, guestUses: 0 }, priced.names);
        if (r.ok) cands.push({ id: reward.id, label: REWARD_LABEL[reward.reason] ?? "Reward", amount: r.amount, dealId: null, rewardCodeId: reward.id, isCode: true });
        else [codeStatus, codeMessage] = ["invalid", r.reason];
      }
    } else [codeStatus, codeMessage] = ["invalid", REASONS.invalid];
  }

  const best = pickBest(cands);
  if (typed && codeStatus === "none") {
    const mine = cands.find((c) => c.isCode)!;
    codeStatus = best === mine ? "applied" : "better";
    if (codeStatus === "better") codeMessage = `A better deal was applied: ${best!.label}`;
  }
  if (!best) return { ...NONE, codeStatus, codeMessage, nudges: nudges.slice(0, 2) };
  return {
    discount: best.amount,
    label: best.label,
    dealId: best.dealId,
    rewardCodeId: best.rewardCodeId,
    codeStatus,
    codeMessage,
    nudges: nudges.slice(0, 2),
  };
}

/** Dine-in at a restaurant that takes payment at the end: deals are applied to the bill instead. */
export const onBill = (orderType: string, dineInPayment: string | null | undefined) => orderType === "DINE_IN" && dineInPayment !== "ON_ORDER";

/** The public quote: what checkout shows before the guest orders. Saves and claims nothing. */
export async function quoteOrder(businessId: string, input: QuoteInput): Promise<Quote> {
  const business = await prismadb.business.findUnique({ where: { id: businessId }, select: { id: true, plan: true, planUntil: true, timeZone: true, dineInPayment: true } });
  if (!business) throw new Error("Restaurant not found");
  const priced = await priceOrderItems(businessId, input.items);
  // A table that pays at the end gets its deal when the bill is paid, not on each order.
  const d = onBill(input.orderType, business.dineInPayment)
    ? { ...NONE, ...(input.code?.trim() ? { codeStatus: "invalid" as const, codeMessage: "Deals come off your bill when you pay." } : {}) }
    : await discountFor(business, priced, input);
  const deliveryCharge = input.orderType === "DELIVERY" ? DELIVERY_FEE : 0;
  return { ...d, subtotal: priced.subtotal, deliveryCharge, total: orderTotal(priced.subtotal, d.discount, deliveryCharge) };
}

/** Claim the use inside the order transaction. False = someone else just took the last one. */
export async function claimDiscount(tx: Prisma.TransactionClient, d: Discount): Promise<boolean> {
  if (d.dealId) {
    const deal = await tx.deal.findUnique({ where: { id: d.dealId }, select: { maxUses: true } });
    if (!deal) return false;
    const r = await tx.deal.updateMany({
      where: { id: d.dealId, isActive: true, ...(deal.maxUses != null ? { uses: { lt: deal.maxUses } } : {}) },
      data: { uses: { increment: 1 } },
    });
    return r.count === 1;
  }
  if (d.rewardCodeId) {
    const r = await tx.rewardCode.updateMany({
      where: { id: d.rewardCodeId, usedAt: null, expiresAt: { gt: new Date() } },
      data: { usedAt: new Date() },
    });
    return r.count === 1;
  }
  return true;
}

/**
 * A cancelled order gives its deal use or personal code back, exactly once: the ids are
 * cleared by a guarded update first. The discount amount and label stay as history.
 */
export async function releaseDiscount(orderId: string) {
  const o = await prismadb.order.findUnique({ where: { id: orderId }, select: { status: true, dealId: true, rewardCodeId: true } });
  if (!o || o.status !== "CANCELLED" || (!o.dealId && !o.rewardCodeId)) return;
  const r = await prismadb.order.updateMany({
    where: { id: orderId, status: "CANCELLED", dealId: o.dealId, rewardCodeId: o.rewardCodeId },
    data: { dealId: null, rewardCodeId: null },
  });
  if (!r.count) return;
  if (o.dealId) await prismadb.deal.updateMany({ where: { id: o.dealId, uses: { gt: 0 } }, data: { uses: { decrement: 1 } } });
  if (o.rewardCodeId) await prismadb.rewardCode.updateMany({ where: { id: o.rewardCodeId, orderId }, data: { usedAt: null, orderId: null } });
}

export type StorefrontDeals = {
  /** Whole-order automatic deals that are running (on now first), for the banner. when: "Weekdays 12:00–15:00". */
  banner: { id: string; name: string; badge: string; minSubtotal: number | null; live: boolean; when: string | null }[];
  /** Dish id → short deal text, for automatic dish deals that are on now. */
  dishBadges: Record<string, string>;
  /** Dish id → every automatic dish deal on it now (name and short text), for staff in Waiter. */
  dishDeals: Record<string, { name: string; badge: string }[]>;
};

/**
 * What the website advertises: automatic, non-member deals that are on right now. Coded deals
 * are never shown (the code is the secret). Empty on Free.
 */
export async function storefrontDeals(b: Biz & { categories: { id: string; menues: { id: string }[] }[] }, orderType?: OrderType): Promise<StorefrontDeals> {
  const now = new Date();
  if (!can(b, "deals", now)) return { banner: [], dishBadges: {}, dishDeals: {} };
  // Running = switched on, started, not ended and not used up. Live = also inside its days and hours now.
  const deals = (await prismadb.deal.findMany({ where: { businessId: b.id, isActive: true, code: null, membersOnly: false }, orderBy: { createdAt: "asc" } })).filter(
    (d) =>
      (!d.startsAt || d.startsAt <= now) &&
      (!d.endsAt || d.endsAt > now) &&
      (d.maxUses == null || d.uses < d.maxUses) &&
      (!orderType || !d.orderTypes.length || d.orderTypes.includes(orderType)),
  );
  const banner: StorefrontDeals["banner"] = [];
  const dishBadges: Record<string, string> = {};
  const dishDeals: StorefrontDeals["dishDeals"] = {};
  for (const d of deals) {
    const badge = badgeText(d);
    const live = isLiveNow(d, now, b.timeZone);
    if (d.scope === "ORDER" || d.kind === "FREE_DELIVERY") {
      banner.push({ id: d.id, name: d.name, badge, minSubtotal: d.minSubtotal, live, when: live ? null : scheduleText(d) });
      continue;
    }
    if (!live) continue; // dish badges only while the deal applies, so the menu never promises a price checkout won't give
    const ids = new Set(d.menuIds);
    for (const c of b.categories) if (d.categoryIds.includes(c.id)) for (const m of c.menues) ids.add(m.id);
    for (const id of Array.from(ids)) {
      dishBadges[id] ??= badge; // the oldest deal's text wins on a dish
      (dishDeals[id] ??= []).push({ name: d.name, badge });
    }
  }
  return { banner: banner.sort((x, y) => Number(y.live) - Number(x.live)).slice(0, 3), dishBadges, dishDeals };
}

/**
 * Creates a personal one-time code once per key (e.g. "loyalty:<memberId>:2"). Gives back the code,
 * and created: false when the key already had one (a retry, a status flip, a parallel send).
 */
export async function issueRewardCode(data: {
  businessId: string; businessName: string; key: string; email: string; reason: string;
  kind: DealRule["kind"]; value: number; days: number;
}): Promise<{ code: string; kind: DealRule["kind"]; value: number; expiresAt: Date; created: boolean } | null> {
  const dup = (e: unknown) => e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002";
  for (let i = 0; i < 3; i++) {
    const found = await prismadb.rewardCode.findUnique({ where: { key: data.key } });
    if (found) return { ...found, created: false };
    try {
      const r = await prismadb.rewardCode.create({
        data: {
          businessId: data.businessId, key: data.key, email: data.email.toLowerCase(), reason: data.reason, kind: data.kind, value: data.value,
          code: makeCode(codePrefix(data.businessName), randomBytes(6)),
          expiresAt: new Date(Date.now() + data.days * 86_400_000),
        },
      });
      return { ...r, created: true };
    } catch (e) {
      if (!dup(e)) throw e; // same key from a parallel call, or a code clash: look again / new code
    }
  }
  return null;
}

/** "10% off your next order", "free delivery on your next order". */
export const rewardText = (kind: string, value: number) =>
  kind === "FREE_DELIVERY" ? "free delivery on your next order" : `${badgeText({ kind: kind as "PERCENT", value, buyQty: null, getQty: null, getPercent: null })} your next order`;
