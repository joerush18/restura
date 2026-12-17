import prismadb from "@restura/lib/prismadb";
import { SHOWN } from "@restura/lib/orders/shown";
import { orderCode } from "@restura/lib/orders/kitchen";
import { itemsLine, newOrderText, present, statusText, type ActivityKind, type OrderSource, type Presented } from "@restura/lib/activity/text";
import { logError } from "@restura/lib/utils/error-handler";
import { getAccess } from "@restura/lib/auth/access";

// ---- The floor plan's Activity log. Writing to it never fails the thing being logged. ----

export type ActivityEntry = { businessId: string; kind: ActivityKind; text: string; detail?: string | null; tableId?: string | null; tableName?: string | null; orderId?: string | null;
  /** Who did it. Left out: the signed-in person, if any. null: nobody (guests, automatic rules, webhooks). */
  actor?: string | null;
};

/** The signed-in person's name in this restaurant; null outside a request (webhooks) or for guests. */
async function actorFor(businessId: string): Promise<string | null> {
  try {
    return (await getAccess(businessId))?.name ?? null;
  } catch {
    return null;
  }
}

export async function logActivity(e: ActivityEntry): Promise<void> {
  try {
    const actorName = e.actor === undefined ? await actorFor(e.businessId) : e.actor;
    await prismadb.activityLog.create({
      data: { businessId: e.businessId, kind: e.kind, text: e.text.slice(0, 200), detail: e.detail?.slice(0, 300) ?? null, tableId: e.tableId ?? null, tableName: e.tableName ?? null, orderId: e.orderId ?? null, actorName: actorName?.slice(0, 80) ?? null },
    });
  } catch (err) {
    logError(err, "Activity log");
  }
}

async function orderFacts(orderId: string) {
  return prismadb.order.findUnique({
    where: { id: orderId },
    select: { id: true, businessId: true, orderNumber: true, orderType: true, total: true, tableId: true, table: { select: { name: true } }, orderItems: { select: { quantity: true, menu: { select: { title: true } } } } },
  });
}

/** "New order #AB12 from T3 (QR code)" with its items underneath. */
export async function logNewOrder(orderId: string, source: OrderSource): Promise<void> {
  const o = await orderFacts(orderId).catch(() => null);
  if (!o) return;
  const tableName = o.table?.name ?? null;
  await logActivity({
    businessId: o.businessId,
    kind: "order",
    orderId: o.id,
    tableId: o.tableId,
    tableName,
    text: newOrderText(source),
    actor: source === "waiter" ? undefined : null, // guests ordering online or by QR aren't staff
    detail: itemsLine(o.orderItems.map((i) => ({ quantity: i.quantity, title: i.menu.title }))),
  });
}

/** "Order accepted" (the table and number are shown beside it). auto = changed by the automatic rules, not by staff. */
export async function logOrderStatus(orderId: string, status: string, auto = false): Promise<void> {
  const o = await orderFacts(orderId).catch(() => null);
  if (!o) return;
  const tableName = o.table?.name ?? null;
  const text = statusText(status, auto);
  if (!text) return;
  await logActivity({ businessId: o.businessId, kind: "order", orderId: o.id, tableId: o.tableId, tableName, text, actor: auto ? null : undefined });
}

/** A payment line for one order ("Paid online", "Paid at counter · cash", "Refunded"); its total is shown beside it. */
export async function logOrderPayment(orderId: string, what: string): Promise<void> {
  const o = await orderFacts(orderId).catch(() => null);
  if (!o) return;
  await logActivity({ businessId: o.businessId, kind: "payment", orderId: o.id, tableId: o.tableId, tableName: o.table?.name ?? null, text: what });
}

/** A table line ("Walk-in seated"), with the table's name kept as it was. */
export async function logTable(tableId: string, text: string, kind: ActivityKind = "table", detail: string | null = null): Promise<void> {
  const t = await prismadb.table.findUnique({ where: { id: tableId }, select: { businessId: true, name: true } }).catch(() => null);
  if (!t) return;
  await logActivity({ businessId: t.businessId, kind, tableId, tableName: t.name, text, detail });
}

/** Lines that need attention; lib/activity/text.ts present() marks the same ones red. */
const ISSUE_WORDS = ["cancelled", "without paying", "refunded"];

export type ActivityCounts = { all: number; order: number; table: number; payment: number; issues: number };

/** How many lines of each kind today, for the summary and the filters. */
export async function countActivity(businessId: string, since: Date, tableId: string | null = null): Promise<ActivityCounts> {
  const where = { businessId, createdAt: { gte: since }, ...(tableId ? { tableId } : {}) };
  const [groups, issues] = await Promise.all([
    prismadb.activityLog.groupBy({ by: ["kind"], where, _count: { _all: true } }),
    prismadb.activityLog.count({ where: { ...where, OR: ISSUE_WORDS.map((w) => ({ text: { contains: w, mode: "insensitive" as const } })) } }),
  ]);
  const n = (k: string) => groups.find((g) => g.kind === k)?._count._all ?? 0;
  return { all: n("order") + n("table") + n("payment"), order: n("order"), table: n("table"), payment: n("payment"), issues };
}

export type ActivityRow = Presented & { id: string; kind: ActivityKind; tableId: string | null; at: string };

/** Newest first: since a time (today's service), optionally one kind or one table, paged by `before`. */
export async function listActivity(
  businessId: string,
  q: { since: Date; kind?: ActivityKind | null; issues?: boolean; search?: string | null; tableId?: string | null; before?: string | null; take?: number },
): Promise<ActivityRow[]> {
  const search = q.search?.trim().replace(/^#/, "").slice(0, 60) || null;
  // Searching "A1B2" finds that order's lines too: the number lives on the order, not the log line.
  const orderIds = search
    ? (await prismadb.order.findMany({ where: { businessId, ...SHOWN, orderNumber: { contains: search, mode: "insensitive" } }, select: { id: true }, take: 50 })).map((o) => o.id)
    : [];
  const rows = await prismadb.activityLog.findMany({
    where: {
      businessId,
      createdAt: { gte: q.since, ...(q.before ? { lt: new Date(q.before) } : {}) },
      ...(q.kind ? { kind: q.kind } : {}),
      ...(q.tableId ? { tableId: q.tableId } : {}),
      AND: [
        q.issues ? { OR: ISSUE_WORDS.map((w) => ({ text: { contains: w, mode: "insensitive" as const } })) } : {},
        search
          ? {
              OR: [
                { text: { contains: search, mode: "insensitive" as const } },
                { detail: { contains: search, mode: "insensitive" as const } },
                { tableName: { contains: search, mode: "insensitive" as const } },
                { actorName: { contains: search, mode: "insensitive" as const } },
                ...(orderIds.length ? [{ orderId: { in: orderIds } }] : []),
              ],
            }
          : {},
      ],
    },
    orderBy: { createdAt: "desc" },
    take: Math.min(Math.max(q.take ?? 30, 1), 100),
  });
  // The order number, pickup/delivery and total come from the order itself (one query for the page).
  const ids = Array.from(new Set(rows.flatMap((r) => (r.orderId ? [r.orderId] : []))));
  const orders = ids.length ? await prismadb.order.findMany({ where: { id: { in: ids }, businessId }, select: { id: true, orderNumber: true, orderType: true, total: true } }) : [];
  const byId = new Map(orders.map((o) => [o.id, { code: orderCode(o.orderNumber) ?? o.orderNumber, orderType: o.orderType, total: o.total }]));
  return rows.map((r) => ({
    id: r.id,
    kind: r.kind as ActivityKind,
    tableId: r.tableId,
    at: r.createdAt.toISOString(),
    ...present(r, r.orderId ? byId.get(r.orderId) ?? null : null),
  }));
}
