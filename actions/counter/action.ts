"use server";

import { unserved } from "@restura/lib/bills/rules";
import { logTable } from "@restura/services/activity.service";
import prismadb from "@restura/lib/prismadb";
import { allowed, assertCan } from "@restura/lib/auth/access";
import { guestsLeft } from "@restura/actions/floor/action";
import { createOrder } from "@restura/services/order.service";
import { quoteOrder, storefrontDeals } from "@restura/services/deal.service";
import { billDeals, billView, openBillForTable, openBills, settleBill, type BillView } from "@restura/services/bill.service";
import { parseSlots, slotAllows } from "@restura/lib/deals/combo";
import type { ComboRef } from "@restura/services/pricing.service";
import { OrderInputError } from "@restura/lib/orders/price";
import { orderCode } from "@restura/lib/orders/kitchen";
import { parseGroups, type OptionGroup, type Selection } from "@restura/lib/menu/options";
import { can } from "@restura/lib/plans/features";
import { logError } from "@restura/lib/utils/error-handler";

export type CounterDish = { id: string; title: string; description: string; image: string | null; price: number; options: OptionGroup[] };
export type CounterData = {
  categories: { id: string; title: string; dishes: CounterDish[] }[];
  tables: { id: string; name: string; seated: string | null }[];
  openBills: BillView[];
  dineInPayment: "AT_END" | "ON_ORDER";
  /** Combos that are on, each slot with the dishes it can take (available ones only). */
  combos: { id: string; name: string; price: number; slots: { id: string; name: string; qty: number; dishIds: string[] }[] }[];
  /** Dish id → the automatic dine-in deals on that dish right now. */
  dishDeals: Record<string, { name: string; badge: string }[]>;
};

/** Everything the Counter screen needs: the menu (available dishes), tables (Pro) and open bills. */
export async function counterData(businessId: string): Promise<CounterData> {
  await assertCan(businessId, "orders.take");
  const b = await prismadb.business.findUnique({
    where: { id: businessId },
    include: {
      categories: { include: { menues: { where: { isAvailable: true }, orderBy: { title: "asc" } } }, orderBy: { createdAt: "asc" } },
    },
  });
  if (!b) throw new Error("Restaurant not found");
  const tables = can(b, "tableOrdering", new Date())
    ? (
        await prismadb.table.findMany({
          where: { businessId, isActive: true },
          select: { id: true, name: true, status: { select: { status: true, customerName: true, numberOfGuests: true } } },
          orderBy: { name: "asc" },
        })
      ).map((t) => ({
        id: t.id,
        name: t.name,
        seated:
          t.status?.status === "OCCUPIED"
            ? [t.status.customerName, t.status.numberOfGuests ? `${t.status.numberOfGuests} guests` : null].filter(Boolean).join(" · ") || "Seated"
            : null,
      }))
    : [];
  const live = new Map<string, { id: string; categoryIds: string[] }>();
  for (const c of b.categories) for (const m of c.menues) live.set(m.id, { id: m.id, categoryIds: [...(live.get(m.id)?.categoryIds ?? []), c.id] });
  const combos = can(b, "deals", new Date())
    ? (await prismadb.combo.findMany({ where: { businessId, isActive: true }, orderBy: { name: "asc" } }))
        .map((c) => ({
          id: c.id,
          name: c.name,
          price: c.price,
          slots: parseSlots(c.slots).map((s) => ({ id: s.id, name: s.name, qty: s.qty, dishIds: Array.from(live.values()).filter((d) => slotAllows(s, d)).map((d) => d.id) })),
        }))
        // A combo with a slot nobody can fill (its dishes sold out) isn't offered.
        .filter((c) => c.slots.length && c.slots.every((s) => s.dishIds.length))
    : [];
  return {
    combos,
    dishDeals: (await storefrontDeals(b, "DINE_IN")).dishDeals,
    categories: b.categories
      .map((c) => ({ id: c.id, title: c.title, dishes: c.menues.map((m) => ({ id: m.id, title: m.title, description: m.description, image: m.image, price: Number(m.price) || 0, options: parseGroups(m.options) })) }))
      .filter((c) => c.dishes.length),
    tables,
    openBills: await openBills(businessId),
    dineInPayment: b.dineInPayment,
  };
}

export type CounterInput = {
  tableId: string;
  pay: "CASH" | "CARD" | null;
  code: string | null;
  items: { menuId: string; quantity: number; options?: Selection; note?: string; combo?: ComboRef }[];
};

/**
 * Staff ring up a round for a table. Guests (walk-ins too) are seated at a table, and every order
 * and the bill belong to it. Prices, options and deals are worked out on the server.
 */
export async function placeCounterOrder(businessId: string, input: CounterInput): Promise<{ ok: true; code: string } | { ok: false; message: string }> {
  await assertCan(businessId, "orders.take");
  if (!input.items?.length) return { ok: false, message: "Add a dish first." };
  if (!input.tableId) return { ok: false, message: "Choose a table." };
  const seat = await prismadb.tableStatus.findUnique({ where: { tableId: input.tableId }, select: { status: true, customerName: true } });
  try {
    const { order } = await createOrder({
      businessId,
      orderType: "DINE_IN",
      customerName: (seat?.status === "OCCUPIED" && seat.customerName) || "Walk-in",
      customerEmail: "",
      customerPhone: "",
      tableId: input.tableId,
      code: input.code?.trim() || null,
      origin: "",
      items: input.items,
      staff: { pay: input.pay },
    });
    // Ordering for a table that isn't seated yet seats it on the floor plan.
    if (seat?.status !== "OCCUPIED") {
      await prismadb.tableStatus.upsert({
        where: { tableId: input.tableId },
        create: { tableId: input.tableId, status: "OCCUPIED", numberOfGuests: 0 },
        update: { status: "OCCUPIED", customerName: null, numberOfGuests: 0 },
      });
      await logTable(input.tableId, "Guests seated", "table", "From Take order");
    }
    return { ok: true, code: orderCode(order.orderNumber) ?? order.orderNumber };
  } catch (e) {
    if (e instanceof OrderInputError) return { ok: false, message: e.message };
    logError(e, "Counter order");
    return { ok: false, message: "Couldn't place the order. Please try again." };
  }
}

async function ownBill(billId: string) {
  const bill = await prismadb.bill.findUnique({ where: { id: billId }, select: { businessId: true, tableId: true } });
  if (!bill || !(await allowed(bill.businessId, "bills.pay"))) throw new Error("Not allowed");
  return bill;
}

/** The deals this bill can use when it's paid (best first), checking a typed code too. */
export async function dealsForBill(billId: string, code: string | null) {
  await ownBill(billId);
  return billDeals(billId, code?.trim() || null);
}

/** Paid cash / Paid card, with the chosen deal. A second tap (or a bill already paid) changes nothing. */
export async function settle(billId: string, method: "CASH" | "CARD", pick: { dealId: string; code?: string | null } | null = null): Promise<{ ok: true } | { ok: false; message: string }> {
  if (method !== "CASH" && method !== "CARD") throw new Error("Not allowed");
  const bill = await ownBill(billId);
  // The bill comes after the food: nothing can be paid while an order on it is still in the kitchen.
  const view = await billView(billId);
  const left = unserved(view?.rounds ?? []).length;
  if (left) return { ok: false, message: left === 1 ? "One order isn't served yet. Mark it served first." : `${left} orders aren't served yet. Mark them served first.` };
  const r = await settleBill(billId, method, pick && typeof pick.dealId === "string" ? { dealId: pick.dealId, code: typeof pick.code === "string" ? pick.code : null } : null);
  if (r.ok && bill.tableId) {
    const paid = await billView(billId);
    const money = (n: number) => `$${n.toFixed(2)}`;
    // The amount goes last in the line: no single order holds a bill's total (lib/activity/text.ts present).
    await logTable(bill.tableId, `Bill paid · ${method === "CASH" ? "cash" : "card"} · ${money(paid?.total ?? 0)}`, "payment", paid?.discount ? `${paid.dealLabel ?? "Deal"} −${money(paid.discount)}` : null);
  }
  // Paid means the guests are done: the table goes to cleaning, as with "Guests left".
  if (r.ok && bill.tableId) await guestsLeft(bill.tableId, true).catch((e) => logError(e, "Table to cleaning after payment"));
  return r;
}

export async function tableBill(tableId: string): Promise<BillView | null> {
  const t = await prismadb.table.findUnique({ where: { id: tableId }, select: { businessId: true } });
  if (!t || !(await allowed(t.businessId, "floor.view"))) throw new Error("Not allowed");
  return openBillForTable(tableId);
}

export async function listOpenBills(businessId: string): Promise<BillView[]> {
  await assertCan(businessId, "floor.view");
  return openBills(businessId);
}

/** The live ticket total (deals and codes included), as the order will be priced. Saves nothing. */
export async function counterQuote(businessId: string, items: CounterInput["items"], code: string | null) {
  await assertCan(businessId, "orders.take");
  if (!items.length) return { subtotal: 0, discount: 0, total: 0, label: null as string | null, codeMessage: null as string | null };
  try {
    const q = await quoteOrder(businessId, { orderType: "DINE_IN", items, code: code?.trim() || null });
    return { subtotal: q.subtotal, discount: q.discount, total: q.total, label: q.label, codeMessage: q.codeMessage };
  } catch (e) {
    if (e instanceof OrderInputError) return { subtotal: 0, discount: 0, total: 0, label: null, codeMessage: e.message };
    throw e;
  }
}

