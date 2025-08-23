import { NextRequest, NextResponse } from "next/server";
import prismadb from "@restura/lib/prismadb";
import { logError } from "@restura/lib/utils/error-handler";

// Force dynamic rendering for this API route
export const dynamic = "force-dynamic";

export async function PATCH(
  request: NextRequest,
  { params }: { params: { bookingId: string } }
) {
  try {
    const body = await request.json();
    const { status } = body;

    const booking = await prismadb.booking.update({
      where: {
        id: params.bookingId,
      },
      data: {
        status,
      },
    });

    return NextResponse.json({ booking });
  } catch (error) {
    logError(error, "Booking update error");
    return NextResponse.json(
      { error: "Failed to update booking" },
      { status: 500 }
    );
  }
}
