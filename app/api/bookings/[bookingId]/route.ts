import { NextRequest, NextResponse } from "next/server";
import { updateBookingStatus } from "@restura/services/booking.service";
import { logError } from "@restura/lib/utils/error-handler";
import { BookingStatus } from "@prisma/client";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: NextRequest,
  { params }: { params: { bookingId: string } }
) {
  try {
    const body = await request.json();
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
