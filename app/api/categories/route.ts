import { NextRequest, NextResponse } from "next/server";
import { getCategoriesByBusiness } from "@restura/services/category.service";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const businessId = searchParams.get("businessId");

  if (!businessId) {
    return NextResponse.json([], { status: 400 });
  }

  const categories = await getCategoriesByBusiness(businessId);
  return NextResponse.json(categories);
}
