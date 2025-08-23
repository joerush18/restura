import { NextRequest, NextResponse } from "next/server";
import prismadb from "@restura/lib/prismadb";
import { logError } from "@restura/lib/utils/error-handler";

// Force dynamic rendering for this API route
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

    // Generate booking number
    const bookingNumber = `BK${Date.now()}${Math.floor(Math.random() * 1000)}`;

    const booking = await prismadb.booking.create({
      data: {
        bookingNumber,
        customerName,
        customerEmail,
        customerPhone,
        numberOfGuests,
        bookingDate: new Date(bookingDate),
        startTime,
        endTime,
        specialRequests,
        businessId,
        // No tableId - will be allocated when they arrive
      },
    });

    return NextResponse.json({ booking }, { status: 201 });
  } catch (error) {
    logError(error, "Booking creation error");
    return NextResponse.json(
      { error: "Failed to create booking" },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const businessId = searchParams.get("businessId");
    const date = searchParams.get("date");

    if (!businessId) {
      return NextResponse.json(
        { error: "Business ID is required" },
        { status: 400 }
      );
    }

    const where: any = { businessId };

    if (date) {
      const startOfDay = new Date(date);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(date);
      endOfDay.setHours(23, 59, 59, 999);

      where.bookingDate = {
        gte: startOfDay,
        lte: endOfDay,
      };
    }

    const bookings = await prismadb.booking.findMany({
      where,
      orderBy: {
        createdAt: "desc", // Show newest bookings first
      },
    });

    return NextResponse.json({ bookings });
  } catch (error) {
    logError(error, "Booking fetch error");
    return NextResponse.json(
      { error: "Failed to fetch bookings" },
      { status: 500 }
    );
  }
}
