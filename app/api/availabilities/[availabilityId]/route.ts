import { NextRequest, NextResponse } from "next/server";
import {
  updateAvailability,
  deleteAvailability,
} from "@restura/services/business.service";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function PATCH(
  request: NextRequest,
  { params }: { params: { availabilityId: string } }
) {
  try {
    const body = await request.json();
    const { start, end, isActive } = body;
    const availability = await updateAvailability(params.availabilityId, {
      start,
      end,
      isActive,
    });
    return NextResponse.json({ availability });
  } catch (error) {
    console.error("Availability update error:", error);
    return NextResponse.json({ error: "Failed to update availability" }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { availabilityId: string } }
) {
  try {
    await deleteAvailability(params.availabilityId);
    return NextResponse.json({ message: "Availability deleted successfully" });
  } catch (error) {
    console.error("Availability deletion error:", error);
    return NextResponse.json({ error: "Failed to delete availability" }, { status: 500 });
  }
}
