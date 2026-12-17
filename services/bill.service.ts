import type { Prisma } from "@prisma/client";
import prismadb from "@restura/lib/prismadb";
import { billLabel, billRounds, billTotal } from "@restura/lib/bills/rules";
import { optionSummary } from "@restura/lib/menu/options";
import { dealsForBill, type BillDealOption, type QuoteLine } from "@restura/lib/deals/rules";
import { splitPrice } from "@restura/lib/deals/combo";
import { can } from "@restura/lib/plans/features";
import { claimDiscount } from "@restura/services/deal.service";

type Db = Prisma.TransactionClient | typeof prismadb;
const cents = (n: number) => Math.round(n * 100) / 100;

/** What a bill can take off when it's paid: its deals (best first), and why a typed code didn't work. */
async function dealOptions(db: Db, billId: string, code: string | null): Promise<{ options: BillDealOption[]; codeMessage: string | null }> {
  const bill = await db.bill.findUnique({
    where: { id: billId },
    select: {
      business: { select: { id: true, plan: true, planUntil: true, timeZone: true } },
      orders: { where: { status: { notIn: ["CANCELLED", "AWAITING_PAYMENT"] }, paymentStatus: "UNPAID" }, select: { orderItems: { select: { menuId: true, quantity: true, price: true, total: true, combo: true, menu: { select: { title: true, categories: { select: { id: true } } } } } } } },
    },
  });
  if (!bill) return { options: [], codeMessage: null };
  const now = new Date();
  if (!can(bill.business, "deals", now)) return { options: [], codeMessage: code?.trim() ? "Deals are part of Pro." : null };
  // Combo dishes already have their price: deals work on the rest.
  const items = bill.orders.flatMap((o) => o.orderItems).filter((i) => !i.combo);
  const lines: QuoteLine[] = items.map((i) => ({ menuId: i.menuId, categoryIds: i.menu.categories.map((c) => c.id), unitPrice: i.price, quantity: i.quantity }));
  const names = Object.fromEntries(items.map((i) => [i.menuId, i.menu.title]));
  const deals = await db.deal.findMany({ where: { businessId: bill.business.id, isActive: true } });
  return dealsForBill(deals, lines, { subtotal: cents(items.reduce((s, i) => s + i.total, 0)), now, timeZone: bill.business.timeZone }, code, names);
}

export async function billDeals(billId: string, code: string | null) {
  return dealOptions(prismadb, billId, code);
}

class SettleRefused extends Error {}

// ---- Bills: one party's running tab. Every dine-in round adds to it; staff settle it once. ----

/** The table's open bill a new round joins, inside the order's transaction (locked, so two taps at once share one). */
export async function openBillId(tx: Prisma.TransactionClient, b: { businessId: string; tableId: string }): Promise<string> {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${b.tableId}))`;
  const open = await tx.bill.findFirst({ where: { tableId: b.tableId, status: "OPEN" }, select: { id: true }, orderBy: { createdAt: "asc" } });
  if (open) return open.id;
  return (await tx.bill.create({ data: { businessId: b.businessId, tableId: b.tableId } })).id;
}

/**
 * Closes an open bill and marks every round on it paid with the same method and time. With a deal,
 * its amount is worked out again here (never trusted from the screen), its use is claimed, and the
 * discount is shared across the rounds so each order's total stays what was actually paid.
 */
export async function settleBill(
  billId: string,
  method: "CASH" | "CARD",
  pick: { dealId: string; code?: string | null } | null = null
): Promise<{ ok: true } | { ok: false; message: string }> {
  const paidAt = new Date();
  // Worked out before the transaction (it reads the menu and the deals), so the transaction stays short.
  let deal: BillDealOption | null = null;
  if (pick) {
    deal = (await dealOptions(prismadb, billId, pick.code ?? null)).options.find((o) => o.dealId === pick.dealId) ?? null;
    if (!deal) return { ok: false, message: "That deal no longer applies to this bill." };
  }
  try {
    return await prismadb.$transaction(
      async (tx) => {
        const r = await tx.bill.updateMany({ where: { id: billId, status: "OPEN" }, data: { status: "PAID", paymentMethod: method, paidAt } });
        if (!r.count) return { ok: false as const, message: "This bill was closed a moment ago." };
        if (deal) {
          if (!(await claimDiscount(tx, { discount: deal.amount, label: deal.label, dealId: deal.dealId, rewardCodeId: null, codeStatus: "none", codeMessage: null, nudges: [] })))
            throw new SettleRefused("That deal has just run out.");
          const orders = await tx.order.findMany({ where: { billId, status: { notIn: ["CANCELLED", "AWAITING_PAYMENT"] }, paymentStatus: "UNPAID" }, select: { id: true, total: true, discount: true }, orderBy: { createdAt: "asc" } });
          const parts = splitPrice(Math.min(deal.amount, orders.reduce((s, o) => s + o.total, 0)), orders.map((o) => o.total));
          const label = deal.label;
          const id = deal.dealId;
          await Promise.all(
            orders.map((o, k) =>
              parts[k]
                ? tx.order.update({ where: { id: o.id }, data: { discount: cents(o.discount + parts[k]), total: cents(Math.max(0, o.total - parts[k])), discountLabel: label, dealId: id } })
                : null
            )
          );
        }
        await tx.order.updateMany({ where: { billId, status: { notIn: ["CANCELLED", "AWAITING_PAYMENT"] }, paymentStatus: "UNPAID" }, data: { paymentStatus: "PAID", paymentMethod: method, paidAt } });
        return { ok: true as const };
      },
      { timeout: 15_000 }
    );
  } catch (e) {
    if (e instanceof SettleRefused) return { ok: false, message: e.message };
    throw e;
  }
}

export type BillView = {
  id: string;
  businessId: string;
  label: string;
  status: "OPEN" | "PAID";
  total: number;
  /** Taken off when the bill was paid, and the deal's name. */
  discount: number;
  dealLabel: string | null;
  paidAt: string | null;
  method: string | null;
  tableId: string | null;
  rounds: { id: string; orderNumber: string; status: string; total: number; createdAt: string; items: { id: string; menuId: string; title: string; quantity: number; total: number; detail: string; chosen: unknown; note: string | null; combo: string | null }[] }[];
};

const BILL_INCLUDE = {
  table: { select: { name: true } },
  orders: {
    orderBy: { createdAt: "asc" as const },
    select: {
      id: true,
      orderNumber: true,
      status: true,
      total: true,
      discount: true,
      discountLabel: true,
      createdAt: true,
      orderItems: { select: { id: true, menuId: true, quantity: true, total: true, options: true, note: true, combo: true, menu: { select: { title: true } } } },
    },
  },
} satisfies Prisma.BillInclude;

type BillRow = Prisma.BillGetPayload<{ include: typeof BILL_INCLUDE }>;

const comboName = (c: unknown) => (c && typeof c === "object" && typeof (c as { name?: unknown }).name === "string" ? (c as { name: string }).name : null);

function toView(b: BillRow): BillView {
  const rounds = billRounds(b.orders.map((o) => ({ ...o, status: String(o.status) })));
  return {
    id: b.id,
    businessId: b.businessId,
    label: billLabel({ tableName: b.table?.name ?? null, name: b.name }),
    status: b.status,
    total: billTotal(rounds),
    discount: cents(rounds.reduce((s, o) => s + o.discount, 0)),
    dealLabel: rounds.find((o) => o.discountLabel)?.discountLabel ?? null,
    paidAt: b.paidAt?.toISOString() ?? null,
    method: b.paymentMethod,
    tableId: b.tableId,
    rounds: rounds.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      status: o.status,
      total: o.total,
      createdAt: o.createdAt.toISOString(),
      items: o.orderItems.map((i) => ({ id: i.id, menuId: i.menuId, title: i.menu.title, quantity: i.quantity, total: i.total, detail: optionSummary(i.options, i.note), chosen: i.options, note: i.note, combo: comboName(i.combo) })),
    })),
  };
}

export async function billView(billId: string): Promise<BillView | null> {
  const b = await prismadb.bill.findUnique({ where: { id: billId }, include: BILL_INCLUDE });
  return b ? toView(b) : null;
}

export async function openBillForTable(tableId: string): Promise<BillView | null> {
  const b = await prismadb.bill.findFirst({ where: { tableId, status: "OPEN" }, include: BILL_INCLUDE, orderBy: { createdAt: "asc" } });
  return b ? toView(b) : null;
}

/** Every open bill, oldest first (tables and walk-ins). */
export async function openBills(businessId: string): Promise<BillView[]> {
  const rows = await prismadb.bill.findMany({ where: { businessId, status: "OPEN" }, include: BILL_INCLUDE, orderBy: { createdAt: "asc" } });
  return rows.map(toView);
}

