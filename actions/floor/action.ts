"use server";

import { countActivity, listActivity, logTable } from "@restura/services/activity.service";
import prismadb from "@restura/lib/prismadb";
import { openBillForTable } from "@restura/services/bill.service";
import { allowed } from "@restura/lib/auth/access";
import { SHOWN } from "@restura/lib/orders/shown";
import { requireFeature } from "@restura/lib/plans/server";
import { bookingStart, NO_SHOW_AFTER_MIN, tableState, toMin, type TableState } from "@restura/lib/floor/floor";
import { applyBookingRules, clampTz, byName, findTableFor, HOLDS_TABLE, localDay } from "@restura/services/booking.service";
import { emailForBooking } from "@restura/services/email.service";

/** Table positions are percentages of the floor plan. */
const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

export type FloorBooking = {
  id: string;
  bookingNumber: string;
  name: string;
  guests: number;
  startTime: string;
  endTime: string;
  status: string;
  tableId: string | null;
  start: string;
};

export type FloorTable = {
  id: string;
  name: string;
  capacity: number;
  x: number;
  y: number;
  isActive: boolean;
  state: TableState;
  since: string | null;
  guests: number | null;
  guestName: string | null;
  order: { id: string; orderNumber: string; status: string } | null;
  nextBooking: FloorBooking | null;
};

async function guardTable(tableId: string) {
  const table = await prismadb.table.findUnique({ where: { id: tableId }, select: { id: true, businessId: true } });
  if (!table || !(await allowed(table.businessId, "floor.seat"))) throw new Error("Not allowed");
  await requireFeature(table.businessId, "floor");
  return table;
}

/** Everything the floor plan and timeline show, for the dashboard's "today". Owner only. */
export async function getFloor(businessId: string, tzOffsetMin: number) {
  if (!(await allowed(businessId, "floor.view"))) throw new Error("Not allowed");
  await requireFeature(businessId, "floor");
  tzOffsetMin = clampTz(tzOffsetMin);
  await applyBookingRules(businessId, tzOffsetMin);
  const now = new Date();
  const today = localDay(now, tzOffsetMin);

  const [tables, bookings, activeOrders, doneOrders] = await Promise.all([
    prismadb.table.findMany({ where: { businessId }, include: { status: true } }),
    prismadb.booking.findMany({
      where: { businessId, bookingDate: today, status: { in: [...HOLDS_TABLE, "COMPLETED", "NO_SHOW"] } },
      orderBy: { startTime: "asc" },
    }),
    prismadb.order.findMany({
      // Served rounds still on an open bill keep the table seated: the guests are eating and haven't paid.
      where: {
        businessId,
        tableId: { not: null },
        OR: [{ status: { in: ["PENDING", "CONFIRMED", "PREPARING", "READY"] } }, { status: "DELIVERED", bill: { status: "OPEN" } }],
      },
      select: { id: true, orderNumber: true, status: true, tableId: true, createdAt: true },
      orderBy: { createdAt: "asc" },
    }),
    prismadb.order.groupBy({
      by: ["tableId"],
      where: { businessId, tableId: { not: null }, status: "DELIVERED", updatedAt: { gt: new Date(now.getTime() - 3 * 3600_000) } },
      _max: { updatedAt: true },
    }),
  ]);

  const view: FloorBooking[] = bookings.map((b) => ({
    id: b.id,
    bookingNumber: b.bookingNumber,
    name: b.customerName,
    guests: b.numberOfGuests,
    startTime: b.startTime,
    endTime: b.endTime,
    status: String(b.status),
    tableId: b.tableId,
    start: bookingStart(b.bookingDate, b.startTime, tzOffsetMin).toISOString(),
  }));

  const floor: FloorTable[] = tables.sort(byName).map((t) => {
    const order = activeOrders.find((o) => o.tableId === t.id) ?? null; // oldest: "seated since"
    const shown = activeOrders.find((o) => o.tableId === t.id && o.status !== "DELIVERED") ?? order;
    const lastDone = doneOrders.find((d) => d.tableId === t.id)?._max.updatedAt ?? null;
    const upcoming = view.find(
      (b) => b.tableId === t.id && (b.status === "PENDING" || b.status === "CONFIRMED") && new Date(b.start) > new Date(now.getTime() - NO_SHOW_AFTER_MIN * 60_000)
    );
    const seatedBooking = view.find((b) => b.tableId === t.id && b.status === "SEATED");
    const manual = t.status ? { status: t.status.status, since: t.status.updatedAt } : null;
    const s = tableState(
      { manual, activeOrder: order, lastDoneAt: lastDone, nextBooking: upcoming ? { start: new Date(upcoming.start) } : null },
      now
    );
    const seatedByHand = s.state === "seated" && manual?.status === "OCCUPIED";
    return {
      id: t.id,
      name: t.name,
      capacity: t.capacity,
      x: clamp(t.positionX), // old or imported tables may hold out-of-range positions; keep them on the plan
      y: clamp(t.positionY),
      isActive: t.isActive,
      state: t.isActive ? s.state : "free",
      since: s.since?.toISOString() ?? null,
      guests: seatedByHand ? t.status!.numberOfGuests || null : seatedBooking?.guests ?? null,
      guestName: seatedByHand ? t.status!.customerName || null : seatedBooking?.name ?? null,
      order: shown ? { id: shown.id, orderNumber: shown.orderNumber, status: String(shown.status) } : null,
      nextBooking: upcoming ?? null,
    };
  });

  return { now: now.toISOString(), tables: floor, bookings: view };
}

async function setTable(tableId: string, data: { status: string; customerName?: string | null; numberOfGuests?: number }) {
  await prismadb.tableStatus.upsert({
    where: { tableId },
    create: { tableId, status: data.status, customerName: data.customerName ?? null, numberOfGuests: data.numberOfGuests ?? 0 },
    update: { status: data.status, customerName: data.customerName ?? null, numberOfGuests: data.numberOfGuests ?? 0 },
  });
}

export async function seatWalkIn(tableId: string, guests: number, name?: string) {
  const t = await guardTable(tableId);
  const n = Math.max(1, Math.min(99, Math.round(Number(guests) || 1)));
  await setTable(t.id, { status: "OCCUPIED", numberOfGuests: n, customerName: name?.trim().slice(0, 80) || null });
  await logTable(t.id, "Walk-in seated", "table", `${n} ${n === 1 ? "guest" : "guests"}${name?.trim() ? ` · ${name.trim().slice(0, 40)}` : ""}`);
}

/** Seat a booking at a table (its own, or another one if staff choose). */
export async function seatBooking(bookingId: string, tableId: string) {
  const t = await guardTable(tableId);
  const b = await prismadb.booking.findFirst({ where: { id: bookingId, businessId: t.businessId } });
  if (!b) throw new Error("Not allowed");
  await prismadb.booking.update({ where: { id: b.id }, data: { status: "SEATED", tableId: t.id } });
  await setTable(t.id, { status: "OCCUPIED", numberOfGuests: b.numberOfGuests, customerName: b.customerName });
  await logTable(t.id, "Booking seated", "table", `${b.customerName} · ${b.numberOfGuests} ${b.numberOfGuests === 1 ? "guest" : "guests"}`);
}

/**
 * Guests have gone: table needs clearing, and its seated booking is complete.
 * An unpaid bill stops it (unless staff choose "Leave anyway"): the bill stays open.
 */
export async function guestsLeft(tableId: string, force = false): Promise<{ unpaid: true } | void> {
  const t = await guardTable(tableId);
  if (!force) {
    const bill = await openBillForTable(t.id);
    if (bill && bill.total > 0) return { unpaid: true };
  }
  const seated = await prismadb.booking.findMany({ where: { tableId: t.id, status: "SEATED" }, select: { id: true } });
  await prismadb.booking.updateMany({ where: { id: { in: seated.map((b) => b.id) }, status: "SEATED" }, data: { status: "COMPLETED" } });
  await setTable(t.id, { status: "CLEANING" });
  const stillOpen = force ? await openBillForTable(t.id) : null;
  if (stillOpen && stillOpen.total > 0) await logTable(t.id, "Left without paying", "table", `$${stillOpen.total.toFixed(2)} still open on the bill`);
  else await logTable(t.id, "Guests left", "table", "Needs clearing");
  for (const b of seated) await emailForBooking(b.id, "COMPLETED");
}

export async function tableReady(tableId: string) {
  const t = await guardTable(tableId);
  await setTable(t.id, { status: "AVAILABLE" });
  await logTable(t.id, "Ready for guests");
}

/** Move a booking to another table (or null = unassigned). Refuses a clash or a table too small. */
export async function moveBooking(bookingId: string, tableId: string | null) {
  const b = await prismadb.booking.findUnique({ where: { id: bookingId } });
  if (!b || !(await allowed(b.businessId, "floor.seat"))) throw new Error("Not allowed");
  await requireFeature(b.businessId, "floor");
  if (tableId) {
    const table = await prismadb.table.findFirst({ where: { id: tableId, businessId: b.businessId }, select: { capacity: true } });
    if (!table) throw new Error("Not allowed");
    if (table.capacity < b.numberOfGuests) return { ok: false, message: `That table seats ${table.capacity}.` };
    const sameTable = await prismadb.booking.findMany({
      where: { businessId: b.businessId, bookingDate: b.bookingDate, tableId, status: { in: HOLDS_TABLE }, NOT: { id: b.id } },
      select: { startTime: true, endTime: true, customerName: true },
    });
    const s = toMin(b.startTime);
    const e = toMin(b.endTime);
    const clash = sameTable.find((c) => toMin(c.startTime) < e && s < toMin(c.endTime));
    if (clash) {
      return { ok: false, message: `Clashes with ${clash.customerName} at ${clash.startTime}.` };
    }
  }
  await prismadb.booking.update({ where: { id: b.id }, data: { tableId } });
  return { ok: true, message: "" };
}

/** Put unassigned bookings on the best free table, if one fits. */
export async function autoAssign(bookingId: string) {
  const b = await prismadb.booking.findUnique({ where: { id: bookingId } });
  if (!b || !(await allowed(b.businessId, "floor.seat"))) throw new Error("Not allowed");
  await requireFeature(b.businessId, "floor");
  const tableId = await findTableFor(b.businessId, b.bookingDate, b.numberOfGuests, b.startTime, b.endTime, b.id);
  if (tableId) await prismadb.booking.update({ where: { id: b.id }, data: { tableId } });
  return tableId;
}

export async function saveLayout(businessId: string, positions: { id: string; x: number; y: number }[]) {
  if (!(await allowed(businessId, "floor.layout"))) throw new Error("Not allowed");
  await requireFeature(businessId, "floor");
  await prismadb.$transaction(
    positions.map((p) =>
      prismadb.table.updateMany({ where: { id: p.id, businessId }, data: { positionX: clamp(p.x), positionY: clamp(p.y) } })
    )
  );
}

/** Add (no id) or edit a table. */
export async function saveTable(
  businessId: string,
  t: { id?: string; name: string; capacity: number; isActive?: boolean; x?: number; y?: number }
) {
  if (!(await allowed(businessId, "floor.layout"))) throw new Error("Not allowed");
  await requireFeature(businessId, "floor");
  const name = t.name.trim().slice(0, 40);
  const capacity = Math.max(1, Math.min(30, Math.round(Number(t.capacity) || 0)));
  if (!name) return { ok: false, message: "Give the table a name." };
  const dupe = await prismadb.table.findFirst({ where: { businessId, name, NOT: t.id ? { id: t.id } : undefined } });
  if (dupe) return { ok: false, message: "Another table already has that name." };
  if (t.id) {
    await prismadb.table.updateMany({ where: { id: t.id, businessId }, data: { name, capacity, isActive: t.isActive ?? true } });
  } else {
    await prismadb.table.create({ data: { businessId, name, capacity, positionX: t.x ?? 45, positionY: t.y ?? 45 } });
  }
  return { ok: true, message: "" };
}

/**
 * A cheap fingerprint of the floor: changes whenever a table, an order or a bill changes. The waiter
 * screen and the floor plan poll it every few seconds and reload only when it moves.
 */
export async function floorStamp(businessId: string): Promise<string> {
  if (!(await allowed(businessId, "floor.view"))) throw new Error("Not allowed");
  const [t, o, b] = await Promise.all([
    prismadb.tableStatus.aggregate({ where: { table: { businessId } }, _max: { updatedAt: true }, _count: true }),
    prismadb.order.aggregate({ where: { businessId, ...SHOWN }, _max: { updatedAt: true } }),
    prismadb.bill.aggregate({ where: { businessId }, _max: { updatedAt: true } }),
  ]);
  return [t._max.updatedAt?.getTime(), t._count, o._max.updatedAt?.getTime(), b._max.updatedAt?.getTime()].join(":");
}

/**
 * Today's Activity (from the restaurant's local midnight), newest first. kind / issues / search /
 * tableId narrow it; before pages back from the oldest line already shown. withCounts adds today's
 * totals in the same request (the summary and the filter tiles).
 */
export async function floorActivity(
  businessId: string,
  q: { tzOffsetMin: number; kind?: "order" | "table" | "payment" | "issues" | null; search?: string | null; tableId?: string | null; before?: string | null; take?: number; withCounts?: boolean },
) {
  if (!(await allowed(businessId, "floor.view"))) throw new Error("Not allowed");
  await requireFeature(businessId, "floor");
  const offset = clampTz(q.tzOffsetMin);
  const local = new Date(Date.now() - offset * 60_000);
  const since = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) + offset * 60_000);
  const kind = q.kind === "order" || q.kind === "table" || q.kind === "payment" ? q.kind : null;
  const tableId = q.tableId ?? null;
  const [rows, counts] = await Promise.all([
    listActivity(businessId, { since, kind, issues: q.kind === "issues", search: typeof q.search === "string" ? q.search : null, tableId, before: q.before ?? null, take: q.take }),
    q.withCounts ? countActivity(businessId, since, tableId) : null,
  ]);
  return { rows, counts };
}
