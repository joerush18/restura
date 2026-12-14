"use server";

import {
  CreateReviewData,
  createReview as serviceCreateReview,
} from "@restura/services/review.service";

export async function createReview(data: CreateReviewData) {
  try {
    return await serviceCreateReview(data);
  } catch (error) {
    throw error;
  }
}
