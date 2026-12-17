import { NextRequest, NextResponse } from "next/server";
import {
  createBooking,
  getBookingsByBusiness,
} from "@restura/services/booking.service";
import { logError } from "@restura/lib/utils/error-handler";
import { allowed } from "@restura/lib/auth/access";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      businessId,
      customerName,
      customerEmail,
      customerPhone,
      numberOfGuests,
      bookingDate,
      startTime,
      endTime,
      specialRequests,
    } = body;

    const booking = await createBooking({
      businessId,
      customerName,
      customerEmail,
      customerPhone,
      numberOfGuests,
      bookingDate,
      startTime,
      endTime,
      specialRequests,
    });

    return NextResponse.json({ booking }, { status: 201 });
  } catch (error) {
    logError(error, "Booking creation error");
    return NextResponse.json({ error: "Failed to create booking" }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const businessId = searchParams.get("businessId");
    const date = searchParams.get("date") ?? undefined;

    if (!businessId) {
      return NextResponse.json({ error: "Business ID is required" }, { status: 400 });
    }

    // The route is public so customers can POST a booking, but the list holds
    // customer names, emails and phones: only the restaurant's owner may read it.
    if (!(await allowed(businessId, "bookings.view"))) {
      return NextResponse.json({ error: "Not allowed" }, { status: 403 });
    }

    const bookings = await getBookingsByBusiness(businessId, date);
    return NextResponse.json({ bookings });
  } catch (error) {
    logError(error, "Booking fetch error");
    return NextResponse.json({ error: "Failed to fetch bookings" }, { status: 500 });
  }
}
