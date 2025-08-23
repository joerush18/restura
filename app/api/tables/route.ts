import { NextRequest, NextResponse } from "next/server";
import prismadb from "@restura/lib/prismadb";
import { logError } from "@restura/lib/utils/error-handler";

// Force dynamic rendering for this API route
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { businessId, name, capacity } = body;

    // Get existing tables to calculate better position
    const existingTables = await prismadb.table.findMany({
      where: { businessId },
      orderBy: { id: "asc" },
    });

    // Calculate automatic position based on table count
    const tableIndex = existingTables.length;
    const gridSize = 4; // 4x4 grid
    const row = Math.floor(tableIndex / gridSize);
    const col = tableIndex % gridSize;

    // Position tables in a grid with proper spacing
    const positionX = 10 + col * 20; // 10% margin + 20% spacing
    const positionY = 10 + row * 20; // 10% margin + 20% spacing

    const table = await prismadb.table.create({
      data: {
        name,
        capacity,
        positionX,
        positionY,
        businessId,
      },
    });

    return NextResponse.json({ table }, { status: 201 });
  } catch (error) {
    logError(error, "Table creation error");
    return NextResponse.json(
      { error: "Failed to create table" },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const businessId = searchParams.get("businessId");

    if (!businessId) {
      return NextResponse.json(
        { error: "Business ID is required" },
        { status: 400 }
      );
    }

    const tables = await prismadb.table.findMany({
      where: {
        businessId,
        isActive: true,
      },
      orderBy: {
        name: "asc",
      },
    });

    return NextResponse.json({ tables });
  } catch (error) {
    logError(error, "Table fetch error");
    return NextResponse.json(
      { error: "Failed to fetch tables" },
      { status: 500 }
    );
  }
}
