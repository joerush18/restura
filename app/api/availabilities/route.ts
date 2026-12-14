import { NextRequest, NextResponse } from "next/server";
import {
  createAvailability,
  getAvailabilitiesByBusiness,
} from "@restura/services/business.service";
import { logError } from "@restura/lib/utils/error-handler";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { businessId, day, start, end } = body;
    const availability = await createAvailability({ businessId, day, start, end, isActive: true });
    return NextResponse.json({ availability }, { status: 201 });
  } catch (error) {
    logError(error, "Availability creation error");
    return NextResponse.json({ error: "Failed to create availability" }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const businessId = searchParams.get("businessId");

    if (!businessId) {
      return NextResponse.json({ error: "Business ID is required" }, { status: 400 });
    }

    const availabilities = await getAvailabilitiesByBusiness(businessId);
    return NextResponse.json({ availabilities });
  } catch (error) {
    logError(error, "Availability fetch error");
    return NextResponse.json({ error: "Failed to fetch availabilities" }, { status: 500 });
  }
}
