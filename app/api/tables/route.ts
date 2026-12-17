import { NextRequest, NextResponse } from "next/server";
import { createTable, getTablesByBusiness } from "@restura/services/table.service";
import { logError } from "@restura/lib/utils/error-handler";
import { allowed } from "@restura/lib/auth/access";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { businessId, name, capacity } = body;
    if (!businessId || !(await allowed(businessId, "floor.layout"))) {
      return NextResponse.json({ error: "Not allowed" }, { status: 403 });
    }
    const table = await createTable({ businessId, name, capacity });
    return NextResponse.json({ table }, { status: 201 });
  } catch (error) {
    logError(error, "Table creation error");
    return NextResponse.json({ error: "Failed to create table" }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const businessId = searchParams.get("businessId");

    if (!businessId) {
      return NextResponse.json({ error: "Business ID is required" }, { status: 400 });
    }

    const tables = await getTablesByBusiness(businessId);
    return NextResponse.json({ tables });
  } catch (error) {
    logError(error, "Table fetch error");
    return NextResponse.json({ error: "Failed to fetch tables" }, { status: 500 });
  }
}
