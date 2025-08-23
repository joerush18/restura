import { NextRequest, NextResponse } from "next/server";
import prismadb from "@restura/lib/prismadb";
import { logError } from "@restura/lib/utils/error-handler";

// Force dynamic rendering for this API route
export const dynamic = "force-dynamic";

export async function PATCH(
  request: NextRequest,
  { params }: { params: { availabilityId: string } }
) {
  try {
    const body = await request.json();
    const { start, end, isActive } = body;

    const availability = await prismadb.availability.update({
      where: {
        id: params.availabilityId,
      },
      data: {
        start,
        end,
        isActive,
      },
    });

    return NextResponse.json({ availability });
  } catch (error) {
    logError(error, "Availability update error");
    return NextResponse.json(
      { error: "Failed to update availability" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { availabilityId: string } }
) {
  try {
    await prismadb.availability.delete({
      where: {
        id: params.availabilityId,
      },
    });

    return NextResponse.json({ message: "Availability deleted successfully" });
  } catch (error) {
    logError(error, "Availability deletion error");
    return NextResponse.json(
      { error: "Failed to delete availability" },
      { status: 500 }
    );
  }
}
