import prismadb from "@restura/lib/prismadb";
import { notifyReview } from "@restura/services/notification.service";

export interface CreateReviewData {
  businessId: string;
  rating: number;
  comment: string;
  customerName: string;
  orderId?: string;
}

export async function createReview(data: CreateReviewData) {
  const review = await prismadb.review.create({ data });
  await notifyReview(review);
  return review;
}

export async function getReviewsByBusiness(businessId: string, limit = 5) {
  return prismadb.review.findMany({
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
  // distribution[0] = number of 1-star reviews … distribution[4] = 5-star
  const distribution = [0, 0, 0, 0, 0];
  for (const r of reviews) {
    const i = Math.min(5, Math.max(1, Math.round(r.rating))) - 1;
    distribution[i] += 1;
  }
  return { total, averageRating, distribution };
}
