import prismadb from "@restura/lib/prismadb";
import { BookingStatus } from "@prisma/client";
import { notifyBooking } from "@restura/services/notification.service";
import { emailForBooking } from "@restura/services/email.service";
import { bookingStart, NO_SHOW_AFTER_MIN, pickTable, toMin } from "@restura/lib/floor/floor";

/** Real UTC offsets run from UTC−12 to UTC+14; anything else is a bad input. */
export const clampTz = (m: number) => Math.max(-840, Math.min(720, Math.round(Number(m) || 0)));


/** Bookings that still hold their table. */
export const HOLDS_TABLE = ["PENDING", "CONFIRMED", "SEATED"] as BookingStatus[];

/** Natural order: "Table 2" before "Table 10". */
export const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, undefined, { numeric: true });

/** Smallest free table that fits the party on that date and time, or null. */
export async function findTableFor(
  businessId: string,
  bookingDate: Date,
  guests: number,
  startTime: string,
  endTime: string,
  ignoreBookingId?: string
) {
  const [tables, sameDay] = await Promise.all([
    prismadb.table.findMany({ where: { businessId, isActive: true }, select: { id: true, name: true, capacity: true } }),
    prismadb.booking.findMany({
      where: { businessId, bookingDate, status: { in: HOLDS_TABLE }, tableId: { not: null }, NOT: ignoreBookingId ? { id: ignoreBookingId } : undefined },
      select: { tableId: true, startTime: true, endTime: true },
    }),
  ]);
  return pickTable(
    tables.sort(byName),
    sameDay.map((b) => ({ tableId: b.tableId!, startMin: toMin(b.startTime), endMin: toMin(b.endTime) })),
    { guests, startMin: toMin(startTime), endMin: toMin(endTime) }
  );
}

export interface CreateBookingData {
  businessId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  numberOfGuests: number;
  bookingDate: string;
  startTime: string;
  endTime: string;
  specialRequests?: string;
}

export async function createBooking(data: CreateBookingData) {
  const bookingNumber = `BK${Date.now()}${Math.floor(Math.random() * 1000)}`;
  const bookingDate = new Date(data.bookingDate);
  // Placed at the best-fitting table automatically; staff can move it. None fits → unassigned.
  const tableId = await findTableFor(data.businessId, bookingDate, data.numberOfGuests, data.startTime, data.endTime).catch(() => null);
  const booking = await prismadb.booking.create({
    data: {
      bookingNumber,
      customerName: data.customerName,
      customerEmail: data.customerEmail,
      customerPhone: data.customerPhone,
      numberOfGuests: data.numberOfGuests,
      bookingDate,
      tableId,
      startTime: data.startTime,
      endTime: data.endTime,
      specialRequests: data.specialRequests,
      businessId: data.businessId,
    },
  });
  await notifyBooking(booking);
  await emailForBooking(booking.id, "created");
  return booking;
}

export async function getBookingsByBusiness(
  businessId: string,
  date?: string
) {
  const dateFilter = date
    ? {
        bookingDate: {
          gte: new Date(new Date(date).setHours(0, 0, 0, 0)),
          lte: new Date(new Date(date).setHours(23, 59, 59, 999)),
        },
      }
    : {};

  return prismadb.booking.findMany({
    where: { businessId, ...dateFilter },
    orderBy: { createdAt: "desc" },
    include: { table: { select: { name: true } } },
  });
}

export async function updateBookingStatus(id: string, status: BookingStatus) {
  const booking = await prismadb.booking.update({ where: { id }, data: { status } });
  await emailForBooking(id, status);
  return booking;
}

/** The dashboard's local calendar day, stored like booking dates (UTC midnight). */
export function localDay(now: Date, tzOffsetMin: number) {
  const local = new Date(now.getTime() - tzOffsetMin * 60_000);
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()));
}

/** Unseated bookings 20+ min past their start become no-shows. Needs the dashboard's timezone. */
export async function applyBookingRules(businessId: string, tzOffsetMin: number) {
  tzOffsetMin = clampTz(tzOffsetMin);
  const now = new Date();
  const due = await prismadb.booking.findMany({
    where: { businessId, status: { in: ["PENDING", "CONFIRMED"] }, bookingDate: { lte: localDay(now, tzOffsetMin) } },
    select: { id: true, bookingDate: true, startTime: true },
    take: 200,
  });
  const late = due.filter(
    (b) => now.getTime() - bookingStart(b.bookingDate, b.startTime, tzOffsetMin).getTime() > NO_SHOW_AFTER_MIN * 60_000
  );
  if (late.length) {
    await prismadb.booking.updateMany({
      where: { id: { in: late.map((b) => b.id) }, status: { in: ["PENDING", "CONFIRMED"] } },
      data: { status: "NO_SHOW" },
    });
  }
}

