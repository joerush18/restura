"use client";

import React, { useState } from "react";
import {
  Star,
  Quote,
  Heart,
  ThumbsUp,
  Award,
  Users,
  Calendar,
  Plus,
} from "lucide-react";
import { Button } from "@restura/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@restura/components/ui/dialog";
import { Textarea } from "@restura/components/ui/textarea";
import { Input } from "@restura/components/ui/input";
import { Label } from "@restura/components/ui/label";

interface Review {
  id: string;
  customerName: string;
  rating: number;
  comment: string;
  createdAt: Date | string;
  businessId: string;
  orderId?: string;
}

interface ReviewsSectionProps {
  businessId: string;
  reviews: Review[];
  reviewStats: {
    total: number;
    averageRating: number;
  };
}

const ReviewsSection = ({
  businessId,
  reviews,
  reviewStats,
}: ReviewsSectionProps) => {
  const { total: totalReviews, averageRating } = reviewStats;
  const [isReviewDialogOpen, setIsReviewDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [reviewForm, setReviewForm] = useState({
    customerName: "",
    rating: 5,
    comment: "",
  });

  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        className={`w-4 h-4 ${
          i < rating ? "text-yellow-400 fill-current" : "text-gray-200"
        }`}
      />
    ));
  };

  const getRandomIcon = () => {
    const icons = [Heart, ThumbsUp, Award, Quote];
    return icons[Math.floor(Math.random() * icons.length)];
  };

  const formatDate = (dateInput: Date | string) => {
    const date =
      typeof dateInput === "string" ? new Date(dateInput) : dateInput;
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/reviews", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          businessId,
          customerName: reviewForm.customerName,
          rating: reviewForm.rating,
          comment: reviewForm.comment,
        }),
      });

      if (response.ok) {
        setIsReviewDialogOpen(false);
        setReviewForm({ customerName: "", rating: 5, comment: "" });
        // Optionally refresh the page or update the reviews list
        window.location.reload();
      } else {
        console.error("Failed to submit review");
      }
    } catch (error) {
      console.error("Error submitting review:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="py-20 bg-gradient-to-br from-white via-gray-50 to-white relative overflow-hidden">
      {/* Background Decoration */}
      <div className="absolute inset-0 bg-gradient-to-br from-green-50/40 via-transparent to-emerald-50/40"></div>
      <div className="absolute top-0 left-1/4 w-72 h-72 bg-gradient-to-br from-green-200/30 to-emerald-200 rounded-full blur-3xl"></div>
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-gradient-to-br from-emerald-200 to-green-200 rounded-full blur-3xl"></div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Reviews Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-12">
          {reviews.map((review, index) => {
            const IconComponent = getRandomIcon();
            return (
              <div key={review.id} className="group relative">
                <div className="bg-white rounded-3xl w-xl hover:shadow-2xl transition-all duration-500 border border-gray-100 relative overflow-hidden h-full p-8">
                  {/* Decorative Elements */}
                  <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-green-100 to-emerald-100 rounded-full -translate-y-8 -translate-x-8 opacity-60 group-hover:opacity-80 transition-opacity"></div>
                  <div className="absolute bottom-0 left-0 w-16 h-16 bg-gradient-to-br from-emerald-100 to-green-100 rounded-full translate-y-6 -translate-x-6 opacity-40 group-hover:opacity-60 transition-opacity"></div>

                  {/* Icon */}
                  <div className="relative z-10 mb-8">
                    <div className="w-16 h-16 bg-gradient-to-br from-green-500 to-emerald-500 rounded-2xl flex items-center justify-center text-white shadow-lg group-hover:shadow-xl transition-shadow">
                      <IconComponent className="w-8 h-8-white drop-shadow-sm" />
                    </div>
                  </div>

                  {/* Rating */}
                  <div className="flex items-center gap-4 mb-8">
                    <div className="flex gap-1">
                      {renderStars(review.rating)}
                    </div>
                    <span className="text-sm font-medium text-gray-600 bg-gray-100 px-4 py-2 rounded-full">
                      {review.rating}/5
                    </span>
                  </div>

                  {/* Review Text */}
                  <blockquote className="text-gray-700 mb-10 leading-relaxed text-lg italic">
                    &ldquo;{review.comment}&rdquo;
                  </blockquote>

                  {/* Author */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 bg-gradient-to-br from-green-400 to-emerald-400 rounded-full flex items-center justify-center text-white font-bold text-lg shadow-lg">
                        {review.customerName.charAt(0)}
                      </div>
                      <div>
                        <div className="font-semibold text-gray-900 text-lg">
                          {review.customerName}
                        </div>
                        <div className="text-sm text-gray-500 flex items-center gap-2">
                          <Calendar className="w-4 h-4" />
                          {formatDate(review.createdAt)}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Hover Effect */}
                  <div className="absolute inset-0 bg-gradient-to-br from-green-500/5 to-emerald-500/5 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Call to Action */}
        <div className="text-center">
          <Dialog
            open={isReviewDialogOpen}
            onOpenChange={setIsReviewDialogOpen}
          >
            <DialogTrigger asChild>
              <Button className="inline-flex items-center gap-3 bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white px-8 py-4 rounded-full text-lg font-semibold shadow-lg hover:shadow-xl transition-all duration-300">
                <Heart className="w-5 h-5" />
                Add Review
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Write a Review</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmitReview} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="customerName">Your Name</Label>
                  <Input
                    id="customerName"
                    value={reviewForm.customerName}
                    onChange={(e) =>
                      setReviewForm({
                        ...reviewForm,
                        customerName: e.target.value,
                      })
                    }
                    placeholder="Enter your name"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label>Rating</Label>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() =>
                          setReviewForm({ ...reviewForm, rating: star })
                        }
                        className={`p-1 rounded ${
                          star <= reviewForm.rating
                            ? "text-yellow-400"
                            : "text-gray-300"
                        }`}
                      >
                        <Star className="w-6 h-6 fill-current" />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="comment">Your Review</Label>
                  <Textarea
                    id="comment"
                    value={reviewForm.comment}
                    onChange={(e) =>
                      setReviewForm({ ...reviewForm, comment: e.target.value })
                    }
                    placeholder="Share your experience..."
                    rows={4}
                    required
                  />
                </div>

                <div className="flex gap-3 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsReviewDialogOpen(false)}
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex-1 bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600"
                  >
                    {isSubmitting ? "Submitting..." : "Submit Review"}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </section>
  );
};

export default ReviewsSection;
