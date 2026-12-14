import prismadb from "@restura/lib/prismadb";
import { BookingStatus } from "@prisma/client";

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
  return prismadb.booking.create({
    data: {
      bookingNumber,
      customerName: data.customerName,
      customerEmail: data.customerEmail,
      customerPhone: data.customerPhone,
      numberOfGuests: data.numberOfGuests,
      bookingDate: new Date(data.bookingDate),
      startTime: data.startTime,
      endTime: data.endTime,
      specialRequests: data.specialRequests,
      businessId: data.businessId,
    },
  });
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
  });
}

export async function updateBookingStatus(id: string, status: BookingStatus) {
  return prismadb.booking.update({ where: { id }, data: { status } });
}
