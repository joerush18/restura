import { NextRequest, NextResponse } from "next/server";
import {
  createReview,
  getReviewsByBusiness,
  getReviewStats,
} from "@restura/services/review.service";
import { logError } from "@restura/lib/utils/error-handler";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { businessId, rating, comment, customerName, orderId } = body;

    if (!businessId || !rating || !comment || !customerName) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const review = await createReview({ businessId, rating, comment, customerName, orderId });
    return NextResponse.json({ success: true, review });
  } catch (error: any) {
    logError(error, "API Error creating review");
    return NextResponse.json(
      { error: error.message || "Failed to submit review" },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const businessId = searchParams.get("businessId");

    if (!businessId) {
      return NextResponse.json({ error: "Business ID is required" }, { status: 400 });
    }

    const [reviews, stats] = await Promise.all([
      getReviewsByBusiness(businessId, 50),
      getReviewStats(businessId),
    ]);

    return NextResponse.json({ success: true, reviews, stats });
  } catch (error: any) {
    logError(error, "API Error fetching reviews");
    return NextResponse.json(
      { error: error.message || "Failed to fetch reviews" },
      { status: 500 }
    );
  }
}
