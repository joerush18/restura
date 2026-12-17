import { NextRequest, NextResponse } from "next/server";
import { upsertTableStatus } from "@restura/services/table.service";
import { logError } from "@restura/lib/utils/error-handler";
import prismadb from "@restura/lib/prismadb";
import { allowed } from "@restura/lib/auth/access";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  { params }: { params: { statusId: string } }
) {
  try {
    // The dashboard sends the table id here (GET maps status.id = table.id), and a table
    // may not have a status row yet: resolve the table either way, then upsert.
    const table = await prismadb.table.findFirst({
      where: { OR: [{ id: params.statusId }, { status: { id: params.statusId } }] },
      select: { id: true, businessId: true },
    });
    if (!table || !(await allowed(table.businessId, "floor.seat"))) {
      return new NextResponse("Not allowed", { status: 403 });
    }
    const body = await req.json();
    const { status, customerName, numberOfGuests, startTime, endTime, notes } = body;

    if (!status) {
      return new NextResponse("Status is required", { status: 400 });
    }

    const updatedStatus = await upsertTableStatus({
      tableId: table.id,
      businessId: table.businessId,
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
