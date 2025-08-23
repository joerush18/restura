import { NextRequest, NextResponse } from "next/server";
import prismadb from "@restura/lib/prismadb";
import { logError } from "@restura/lib/utils/error-handler";

// Force dynamic rendering for this API route
export const dynamic = "force-dynamic";

// Runtime configuration for Vercel
export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { businessId, day, start, end } = body;

    const availability = await prismadb.availability.create({
      data: {
        day,
        start,
        end,
        businessId,
      },
    });

    return NextResponse.json({ availability }, { status: 201 });
  } catch (error) {
    logError(error, "Availability creation error");
    return NextResponse.json(
      { error: "Failed to create availability" },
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

    const availabilities = await prismadb.availability.findMany({
      where: {
        businessId,
        isActive: true,
      },
      orderBy: {
        day: "asc",
      },
    });

    return NextResponse.json({ availabilities });
  } catch (error) {
    logError(error, "Availability fetch error");
    return NextResponse.json(
      { error: "Failed to fetch availabilities" },
      { status: 500 }
    );
  }
}
