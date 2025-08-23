import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs";
import prismadb from "@restura/lib/prismadb";
import { logError } from "@restura/lib/utils/error-handler";

// Force dynamic rendering for this API route
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  try {
    // Optional auth check - allow public access but log if user is authenticated
    const { userId } = auth();

    // Continue with the request even if no user is authenticated
    // This allows the route to work for both authenticated and public access

    const { searchParams } = new URL(req.url);
    const businessId = searchParams.get("businessId");

    if (!businessId) {
      return new NextResponse("Business ID is required", { status: 400 });
    }

    // Get tables with their status
    const tables = await prismadb.table.findMany({
      where: {
        businessId: businessId,
        isActive: true,
      },
      include: {
        status: true,
      },
    });

    // Transform data to match expected format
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
    console.error("TABLE_STATUS_GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    // Optional auth check - allow public access but log if user is authenticated
    const { userId } = auth();

    // Continue with the request even if no user is authenticated
    // This allows the route to work for both authenticated and public access

    const body = await req.json();
    const {
      tableId,
      businessId,
      status,
      customerName,
      numberOfGuests,
      startTime,
      endTime,
      notes,
    } = body;

    if (!tableId || !businessId || !status) {
      return new NextResponse("Missing required fields", { status: 400 });
    }

    // Check if table exists and belongs to the business
    const table = await prismadb.table.findFirst({
      where: {
        id: tableId,
        businessId: businessId,
      },
    });

    if (!table) {
      return new NextResponse("Table not found", { status: 404 });
    }

    // Create or update table status
    const tableStatus = await prismadb.tableStatus.upsert({
      where: {
        tableId: tableId,
      },
      update: {
        status: status,
        customerName: customerName || "",
        numberOfGuests: numberOfGuests || 0,
        startTime: startTime || "",
        endTime: endTime || "",
        notes: notes || "",
        updatedAt: new Date(),
      },
      create: {
        tableId: tableId,
        status: status,
        customerName: customerName || "",
        numberOfGuests: numberOfGuests || 0,
        startTime: startTime || "",
        endTime: endTime || "",
        notes: notes || "",
      },
    });

    return NextResponse.json(tableStatus);
  } catch (error) {
    logError(error, "TABLE_STATUS_POST");
    return new NextResponse("Internal Error", { status: 500 });
  }
}
