import { NextRequest, NextResponse } from "next/server";
import { updateBookingStatus } from "@restura/services/booking.service";
import { logError } from "@restura/lib/utils/error-handler";
import { BookingStatus } from "@prisma/client";
import prismadb from "@restura/lib/prismadb";
import { allowed } from "@restura/lib/auth/access";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: NextRequest,
  { params }: { params: { bookingId: string } }
) {
  try {
    const existing = await prismadb.booking.findUnique({
      where: { id: params.bookingId },
      select: { businessId: true },
    });
    if (!existing || !(await allowed(existing.businessId, "bookings.manage"))) {
      return NextResponse.json({ error: "Not allowed" }, { status: 403 });
    }
    const body = await request.json();
    if (!Object.values(BookingStatus).includes(body.status)) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }
    const booking = await updateBookingStatus(
      params.bookingId,
      body.status as BookingStatus
    );
    return NextResponse.json({ booking });
  } catch (error) {
    logError(error, "Booking update error");
    return NextResponse.json({ error: "Failed to update booking" }, { status: 500 });
  }
}
