"use server";

import prismadb from "@restura/lib/prismadb";
import { isOwner } from "@restura/lib/auth/owner";
import { bookingStart, NO_SHOW_AFTER_MIN, tableState, toMin, type TableState } from "@restura/lib/floor/floor";
import { applyBookingRules, clampTz, byName, findTableFor, HOLDS_TABLE, localDay } from "@restura/services/booking.service";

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
  if (!table || !(await isOwner(table.businessId))) throw new Error("Not allowed");
  return table;
}

/** Everything the floor plan and timeline show, for the dashboard's "today". Owner only. */
export async function getFloor(businessId: string, tzOffsetMin: number) {
  if (!(await isOwner(businessId))) throw new Error("Not allowed");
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
      where: { businessId, tableId: { not: null }, status: { in: ["PENDING", "CONFIRMED", "PREPARING", "READY"] } },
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
    const order = activeOrders.find((o) => o.tableId === t.id) ?? null;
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
      x: t.positionX,
      y: t.positionY,
      isActive: t.isActive,
      state: t.isActive ? s.state : "free",
      since: s.since?.toISOString() ?? null,
      guests: seatedByHand ? t.status!.numberOfGuests || null : seatedBooking?.guests ?? null,
      guestName: seatedByHand ? t.status!.customerName || null : seatedBooking?.name ?? null,
      order: order ? { id: order.id, orderNumber: order.orderNumber, status: String(order.status) } : null,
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
}

/** Seat a booking at a table (its own, or another one if staff choose). */
export async function seatBooking(bookingId: string, tableId: string) {
  const t = await guardTable(tableId);
  const b = await prismadb.booking.findFirst({ where: { id: bookingId, businessId: t.businessId } });
  if (!b) throw new Error("Not allowed");
  await prismadb.booking.update({ where: { id: b.id }, data: { status: "SEATED", tableId: t.id } });
  await setTable(t.id, { status: "OCCUPIED", numberOfGuests: b.numberOfGuests, customerName: b.customerName });
}

/** Guests have gone: table needs clearing, and its seated booking is complete. */
export async function guestsLeft(tableId: string) {
  const t = await guardTable(tableId);
  await prismadb.booking.updateMany({ where: { tableId: t.id, status: "SEATED" }, data: { status: "COMPLETED" } });
  await setTable(t.id, { status: "CLEANING" });
}

export async function tableReady(tableId: string) {
  const t = await guardTable(tableId);
  await setTable(t.id, { status: "AVAILABLE" });
}

/** Move a booking to another table (or null = unassigned). Refuses a clash or a table too small. */
export async function moveBooking(bookingId: string, tableId: string | null) {
  const b = await prismadb.booking.findUnique({ where: { id: bookingId } });
  if (!b || !(await isOwner(b.businessId))) throw new Error("Not allowed");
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
  if (!b || !(await isOwner(b.businessId))) throw new Error("Not allowed");
  const tableId = await findTableFor(b.businessId, b.bookingDate, b.numberOfGuests, b.startTime, b.endTime, b.id);
  if (tableId) await prismadb.booking.update({ where: { id: b.id }, data: { tableId } });
  return tableId;
}

export async function saveLayout(businessId: string, positions: { id: string; x: number; y: number }[]) {
  if (!(await isOwner(businessId))) throw new Error("Not allowed");
  const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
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
  if (!(await isOwner(businessId))) throw new Error("Not allowed");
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
