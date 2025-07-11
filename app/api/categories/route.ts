import { NextRequest, NextResponse } from "next/server";
import prismadb from "@restura/lib/prismadb";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const businessId = searchParams.get("businessId");
  if (!businessId) {
    return NextResponse.json([], { status: 400 });
  }
  const categories = await prismadb.category.findMany({
    where: { businessId },
    orderBy: { title: "asc" },
  });
  return NextResponse.json(categories);
}
