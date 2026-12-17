"use server";

import { Prisma, type DealKind } from "@prisma/client";
import prismadb from "@restura/lib/prismadb";
import { allowed } from "@restura/lib/auth/access";
import { requireFeature } from "@restura/lib/plans/server";
import { can } from "@restura/lib/plans/features";
import { badgeText } from "@restura/lib/deals/rules";
import { cleanDealInput, dealStatus, ruleSummary, type DealInput, type DealStatus } from "@restura/lib/deals/input";
import { COUNTED } from "@restura/lib/orders/shown";
import { cleanCombo, parseSlots, type ComboInput, type ComboSlot } from "@restura/lib/deals/combo";

async function guard(businessId: string) {
  if (!businessId || !(await allowed(businessId, "deals.manage"))) throw new Error("Not allowed");
  await requireFeature(businessId, "deals");
}

export type DealRow = DealInput & {
  id: string;
  isActive: boolean;
  uses: number;
  status: DealStatus;
  badge: string;
  summary: string;
  orders: number;
  sales: number;
  discounts: number;
};

export type DealsPage = {
  deals: DealRow[];
  dishes: { id: string; title: string }[];
  categories: { id: string; title: string }[];
  /** The club is on, so deals can be members-only. */
  club: boolean;
  comeBack: { on: boolean; kind: DealKind; value: number; days: number };
  combos: ComboRow[];
};

export type ComboRow = { id: string; name: string; price: number; slots: ComboSlot[]; isActive: boolean };

/** Everything the Deals page shows: deals with their results, the dish pickers and the come-back setting. */
export async function getDealsPage(businessId: string): Promise<DealsPage> {
  await guard(businessId);
  const [deals, dishes, categories, biz, stats, combos] = await Promise.all([
    prismadb.deal.findMany({ where: { businessId }, orderBy: { createdAt: "desc" } }),
    prismadb.menu.findMany({ where: { businessId }, select: { id: true, title: true }, orderBy: { title: "asc" } }),
    prismadb.category.findMany({ where: { businessId }, select: { id: true, title: true }, orderBy: { title: "asc" } }),
    prismadb.business.findUnique({ where: { id: businessId }, select: { comeBackOn: true, comeBackKind: true, comeBackValue: true, comeBackDays: true, clubOn: true, plan: true, planUntil: true } }),
    prismadb.order.groupBy({
      by: ["dealId"],
      where: { businessId, dealId: { not: null }, ...COUNTED },
      _count: { _all: true },
      _sum: { total: true, discount: true },
    }),
    prismadb.combo.findMany({ where: { businessId }, orderBy: { createdAt: "desc" } }),
  ]);
  const names = Object.fromEntries([...dishes, ...categories].map((x) => [x.id, x.title]));
  const now = new Date();
  return {
    deals: deals.map((d) => {
      const s = stats.find((x) => x.dealId === d.id);
      return {
        ...d,
        startsAt: d.startsAt?.toISOString() ?? null,
        endsAt: d.endsAt?.toISOString() ?? null,
        status: dealStatus(d, now),
        badge: badgeText(d),
        summary: ruleSummary(d, names),
        orders: s?._count._all ?? 0,
        sales: Math.round((s?._sum.total ?? 0) * 100) / 100,
        discounts: Math.round((s?._sum.discount ?? 0) * 100) / 100,
      };
    }),
    dishes,
    categories,
    club: !!biz?.clubOn && can(biz, "club", now),
    combos: combos.map((c) => ({ id: c.id, name: c.name, price: c.price, slots: parseSlots(c.slots), isActive: c.isActive })),
    comeBack: { on: !!biz?.comeBackOn, kind: biz?.comeBackKind ?? "PERCENT", value: biz?.comeBackValue ?? 10, days: biz?.comeBackDays ?? 30 },
  };
}

export async function saveDeal(businessId: string, id: string | null, input: DealInput): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  await guard(businessId);
  const [menus, cats] = await Promise.all([
    prismadb.menu.findMany({ where: { businessId }, select: { id: true } }),
    prismadb.category.findMany({ where: { businessId }, select: { id: true } }),
  ]);
  const clean = cleanDealInput(input, { menuIds: menus.map((m) => m.id), categoryIds: cats.map((c) => c.id) });
  if (!clean.ok) return clean;
  // Members-only needs the club (Pro, switched on); otherwise it's saved as an everyone deal.
  const biz = await prismadb.business.findUnique({ where: { id: businessId }, select: { clubOn: true, plan: true, planUntil: true } });
  const data = { ...clean.data, membersOnly: clean.data.membersOnly && !!biz?.clubOn && can(biz, "club", new Date()) };
  try {
    if (id) {
      const r = await prismadb.deal.updateMany({ where: { id, businessId }, data });
      if (!r.count) return { ok: false, error: "That deal no longer exists" };
      return { ok: true, id };
    }
    const d = await prismadb.deal.create({ data: { ...data, businessId } });
    return { ok: true, id: d.id };
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return { ok: false, error: "A deal with this code already exists" };
    throw e;
  }
}

export async function setDealActive(businessId: string, id: string, on: boolean) {
  await guard(businessId);
  await prismadb.deal.updateMany({ where: { id, businessId }, data: { isActive: !!on } });
  return { ok: true };
}

/** Past orders keep their discount and label; only the deal goes. */
export async function deleteDeal(businessId: string, id: string) {
  await guard(businessId);
  await prismadb.deal.deleteMany({ where: { id, businessId } });
  return { ok: true };
}

export async function saveComeBack(businessId: string, input: { on: boolean; kind: DealKind; value: number; days: number }) {
  await guard(businessId);
  const kind = (["PERCENT", "AMOUNT", "FREE_DELIVERY"] as const).find((k) => k === input.kind);
  if (!kind) return { ok: false, error: "Pick what the code gives" };
  const value = Number(input.value);
  if (kind === "PERCENT" && !(value >= 1 && value <= 100)) return { ok: false, error: "Percent off must be between 1 and 100" };
  if (kind === "AMOUNT" && !(value > 0)) return { ok: false, error: "Amount off must be more than 0" };
  const days = Math.round(Number(input.days));
  if (!(days >= 1 && days <= 365)) return { ok: false, error: "Days valid must be between 1 and 365" };
  await prismadb.business.update({
    where: { id: businessId },
    data: { comeBackOn: !!input.on, comeBackKind: kind, comeBackValue: kind === "FREE_DELIVERY" ? 0 : value, comeBackDays: days },
  });
  return { ok: true };
}

/** Combos: a set meal at a fixed price, taken by staff in Waiter. Slots keep only this restaurant's dishes and categories. */
export async function saveCombo(businessId: string, id: string | null, input: ComboInput): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  await guard(businessId);
  const clean = cleanCombo(input);
  if (!clean.ok) return clean;
  const [menus, cats] = await Promise.all([
    prismadb.menu.findMany({ where: { businessId }, select: { id: true } }),
    prismadb.category.findMany({ where: { businessId }, select: { id: true } }),
  ]);
  const m = new Set(menus.map((x) => x.id));
  const c = new Set(cats.map((x) => x.id));
  const slots = clean.value.slots.map((s) => ({ ...s, menuIds: s.menuIds.filter((x) => m.has(x)), categoryIds: s.categoryIds.filter((x) => c.has(x)) }));
  const data = { name: clean.value.name, price: clean.value.price, slots };
  if (id) {
    const r = await prismadb.combo.updateMany({ where: { id, businessId }, data });
    if (!r.count) return { ok: false, error: "That combo no longer exists" };
    return { ok: true, id };
  }
  const created = await prismadb.combo.create({ data: { ...data, businessId } });
  return { ok: true, id: created.id };
}

export async function setComboActive(businessId: string, id: string, on: boolean) {
  await guard(businessId);
  await prismadb.combo.updateMany({ where: { id, businessId }, data: { isActive: !!on } });
  return { ok: true };
}

/** Past orders keep their dishes and prices; only the combo goes. */
export async function deleteCombo(businessId: string, id: string) {
  await guard(businessId);
  await prismadb.combo.deleteMany({ where: { id, businessId } });
  return { ok: true };
}
