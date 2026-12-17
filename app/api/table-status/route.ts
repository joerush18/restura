import { NextRequest, NextResponse } from "next/server";
import {
  getTablesWithStatus,
  upsertTableStatus,
} from "@restura/services/table.service";
import { logError } from "@restura/lib/utils/error-handler";
import { allowed } from "@restura/lib/auth/access";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const businessId = searchParams.get("businessId");

    if (!businessId) {
      return new NextResponse("Business ID is required", { status: 400 });
    }
    if (!(await allowed(businessId, "floor.view"))) {
      return new NextResponse("Not allowed", { status: 403 });
    }

    const tables = await getTablesWithStatus(businessId);
    const statuses = tables.map((table) => ({
      id: table.id,
      tableId: table.id,
      status: table.status?.status || "AVAILABLE",
      customerName: table.status?.customerName || "",
      numberOfGuests: table.status?.numberOfGuests || 0,
      startTime: table.status?.startTime || "",
      endTime: table.status?.endTime || "",
      notes: table.status?.notes || "",
      updatedAt: table.status?.updatedAt || new Date(),
    }));

    return NextResponse.json({ statuses });
  } catch (error) {
    logError(error, "TABLE_STATUS_GET");
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { tableId, businessId, status, customerName, numberOfGuests, startTime, endTime, notes } =
      body;

    if (!tableId || !businessId || !status) {
      return new NextResponse("Missing required fields", { status: 400 });
    }
    if (!(await allowed(businessId, "floor.seat"))) {
      return new NextResponse("Not allowed", { status: 403 });
    }

    const tableStatus = await upsertTableStatus({
      tableId,
      businessId,
      status,
      customerName,
      numberOfGuests,
      startTime,
      endTime,
      notes,
    });

    if (!tableStatus) {
      return new NextResponse("Table not found", { status: 404 });
    }

    return NextResponse.json(tableStatus);
  } catch (error) {
    logError(error, "TABLE_STATUS_POST");
    return new NextResponse("Internal Error", { status: 500 });
  }
}
