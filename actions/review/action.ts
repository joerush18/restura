import prismadb from "@restura/lib/prismadb";
import { logError } from "@restura/lib/utils/error-handler";

export async function createReview({
  businessId,
  rating,
  comment,
  customerName,
  orderId,
}: {
  businessId: string;
  rating: number;
  comment: string;
  customerName: string;
  orderId?: string;
}) {
  try {
    return await prismadb.review.create({
      data: {
        businessId,
        rating,
        comment,
        customerName,
        orderId,
      },
    });
  } catch (error) {
    logError(error, "Error creating review");
    throw error;
  }
}

export async function getReviewsByBusiness(businessId: string, limit = 5) {
  return await prismadb.review.findMany({
    where: { businessId },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

export async function getReviewStats(businessId: string) {
  const reviews = await prismadb.review.findMany({ where: { businessId } });
  const total = reviews.length;
  const averageRating =
    total > 0 ? reviews.reduce((sum, r) => sum + r.rating, 0) / total : 0;
  return { total, averageRating };
}
