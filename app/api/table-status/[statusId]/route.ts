import { NextRequest, NextResponse } from "next/server";
import { updateTableStatus } from "@restura/services/table.service";
import { logError } from "@restura/lib/utils/error-handler";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  { params }: { params: { statusId: string } }
) {
  try {
    const body = await req.json();
    const { status, customerName, numberOfGuests, startTime, endTime, notes } = body;

    if (!status) {
      return new NextResponse("Status is required", { status: 400 });
    }

    const updatedStatus = await updateTableStatus(params.statusId, {
      status,
      customerName,
      numberOfGuests,
      startTime,
      endTime,
      notes,
    });

    return NextResponse.json(updatedStatus);
  } catch (error) {
    logError(error, "TABLE_STATUS_PATCH");
    return new NextResponse("Internal Error", { status: 500 });
  }
}
