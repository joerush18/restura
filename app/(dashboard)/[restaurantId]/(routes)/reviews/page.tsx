"use client";

import Heading from "@restura/components/custom/Heading";
import { Card } from "@restura/components/ui/card";
import { Badge } from "@restura/components/ui/badge";
import { Button } from "@restura/components/ui/button";
import {
  Star,
  MessageSquare,
  ThumbsUp,
  ThumbsDown,
  Reply,
  MoreVertical,
  User,
  Award,
  Activity,
  CheckCircle2,
  AlertTriangle,
  Clock,
  TrendingUp,
  Heart,
  Sparkles,
  Zap,
  Trophy,
  Users,
  Filter,
  Search,
  Calendar,
  Eye,
  ThumbsUp as ThumbsUpIcon,
  ThumbsDown as ThumbsDownIcon,
  Share2,
  Bookmark,
  Flag,
  Edit,
  Trash2,
  Send,
  Smile,
  Frown,
  Meh,
} from "lucide-react";
import React, { useState, useEffect } from "react";
import useBusiness from "@restura/hooks/useBusiness";

interface Review {
  id: string;
  customerName: string;
  rating: number;
  comment: string;
  createdAt: Date;
  businessId: string;
}

interface ReviewStats {
  total: number;
  averageRating: number;
}

const ReviewsPage = () => {
  const { businessId } = useBusiness();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewStats, setReviewStats] = useState<ReviewStats>({
    total: 0,
    averageRating: 0,
  });
  const [loading, setLoading] = useState(true);
  const [selectedFilter, setSelectedFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");

  // Fetch real reviews from the database
  useEffect(() => {
    const fetchReviews = async () => {
      if (!businessId) return;

      try {
        setLoading(true);
        const response = await fetch(`/api/reviews?businessId=${businessId}`);
        const data = await response.json();

        if (response.ok) {
          setReviews(data.reviews || []);
          setReviewStats(data.stats || { total: 0, averageRating: 0 });
        }
      } catch (error) {
        console.error("Failed to fetch reviews:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchReviews();
  }, [businessId]);

  const getRatingStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        className={`h-4 w-4 ${
          i < rating ? "text-yellow-400 fill-current" : "text-gray-300"
        }`}
      />
    ));
  };

  const getSentimentIcon = (rating: number) => {
    if (rating >= 4) return <Smile className="h-4 w-4 text-green-500" />;
    if (rating <= 2) return <Frown className="h-4 w-4 text-red-500" />;
    return <Meh className="h-4 w-4 text-yellow-500" />;
  };

  const filteredReviews = reviews.filter((review) => {
    const matchesSearch =
      review.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      review.comment.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch;
  });

  const stats = {
    total: reviewStats.total,
    averageRating: reviewStats.averageRating.toFixed(1),
    positiveReviews: reviews.filter((r) => r.rating >= 4).length,
    neutralReviews: reviews.filter((r) => r.rating === 3).length,
    negativeReviews: reviews.filter((r) => r.rating <= 2).length,
  };

  if (loading) {
    return (
      <div className="space-y-8 pb-16 min-h-screen">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-16 min-h-screen">
      {/* Hero Section */}
      <div className="bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 rounded-3xl p-8 border border-blue-100 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-white rounded-2xl shadow-sm border border-blue-100">
              <Award className="h-8 w-8 text-blue-600" />
            </div>
            <div>
              <h1 className="text-4xl font-extrabold text-gray-900 tracking-tight">
                Customer Reviews
              </h1>
              <p className="text-lg text-gray-600 mt-2">
                Build trust and grow your business with customer feedback
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-center">
              <div className="flex items-center justify-center gap-1 mb-1">
                {getRatingStars(Math.round(reviewStats.averageRating))}
              </div>
              <p className="text-2xl font-bold text-gray-900">
                {stats.averageRating}
              </p>
              <p className="text-sm text-gray-600">Average Rating</p>
            </div>
            <Button className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-lg">
              <MessageSquare className="h-4 w-4 mr-2" />
              Respond to All
            </Button>
          </div>
        </div>
      </div>

      {/* Enhanced Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-6">
        <Card className="p-6 bg-gradient-to-br from-blue-500 to-blue-600 text-white border-0 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm font-medium">Total Reviews</p>
              <p className="text-3xl font-bold">{stats.total}</p>
            </div>
            <Users className="h-8 w-8 text-blue-200" />
          </div>
        </Card>

        <Card className="p-6 bg-gradient-to-br from-green-500 to-green-600 text-white border-0 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100 text-sm font-medium">Positive</p>
              <p className="text-3xl font-bold">{stats.positiveReviews}</p>
            </div>
            <Smile className="h-8 w-8 text-green-200" />
          </div>
        </Card>

        <Card className="p-6 bg-gradient-to-br from-yellow-500 to-yellow-600 text-white border-0 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-yellow-100 text-sm font-medium">Neutral</p>
              <p className="text-3xl font-bold">{stats.neutralReviews}</p>
            </div>
            <Meh className="h-8 w-8 text-yellow-200" />
          </div>
        </Card>

        <Card className="p-6 bg-gradient-to-br from-red-500 to-red-600 text-white border-0 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-red-100 text-sm font-medium">Negative</p>
              <p className="text-3xl font-bold">{stats.negativeReviews}</p>
            </div>
            <Frown className="h-8 w-8 text-red-200" />
          </div>
        </Card>

        <Card className="p-6 bg-gradient-to-br from-purple-500 to-purple-600 text-white border-0 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-100 text-sm font-medium">
                Satisfaction
              </p>
              <p className="text-3xl font-bold">
                {stats.total > 0
                  ? Math.round((stats.positiveReviews / stats.total) * 100)
                  : 0}
                %
              </p>
            </div>
            <Heart className="h-8 w-8 text-purple-200" />
          </div>
        </Card>

        <Card className="p-6 bg-gradient-to-br from-indigo-500 to-indigo-600 text-white border-0 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-indigo-100 text-sm font-medium">Avg Rating</p>
              <p className="text-3xl font-bold">{stats.averageRating}</p>
            </div>
            <Star className="h-8 w-8 text-indigo-200" />
          </div>
        </Card>
      </div>

      {/* Search and Filter */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search reviews..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        <div className="flex gap-2">
          <Button
            variant={selectedFilter === "all" ? "default" : "outline"}
            onClick={() => setSelectedFilter("all")}
            size="sm"
            className="capitalize"
          >
            All
          </Button>
          <Button
            variant={selectedFilter === "positive" ? "default" : "outline"}
            onClick={() => setSelectedFilter("positive")}
            size="sm"
            className="capitalize"
          >
            Positive
          </Button>
          <Button
            variant={selectedFilter === "negative" ? "default" : "outline"}
            onClick={() => setSelectedFilter("negative")}
            size="sm"
            className="capitalize"
          >
            Negative
          </Button>
        </div>
      </div>

      {/* Reviews List */}
      <div className="space-y-6">
        {filteredReviews.length === 0 && (
          <Card className="p-12 bg-white border border-gray-100 shadow-sm rounded-2xl text-center">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <MessageSquare className="h-8 w-8 text-gray-400" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              No reviews found
            </h3>
            <p className="text-gray-600">
              Try adjusting your search or filter criteria.
            </p>
          </Card>
        )}
        {filteredReviews.map((review) => (
          <Card
            key={review.id}
            className="p-8 bg-white border border-gray-100 shadow-sm rounded-2xl hover:shadow-md transition-all duration-300 transform hover:-translate-y-1"
          >
            <div className="flex items-start justify-between gap-6">
              {/* Enhanced Avatar */}
              <div className="flex-shrink-0">
                <div className="relative">
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-xl font-bold text-white shadow-lg">
                    {review.customerName
                      .split(" ")
                      .map((n: string) => n[0])
                      .join("")
                      .slice(0, 2)}
                  </div>
                  {/* Assuming verified status is not directly available in the new API response */}
                  {/* If it were, you would add it here */}
                </div>
              </div>

              <div className="flex-1">
                {/* Review Header */}
                <div className="flex items-center gap-3 mb-3">
                  <div className="flex items-center gap-1">
                    {getRatingStars(review.rating)}
                  </div>
                  <span className="font-semibold text-gray-900 text-lg">
                    {review.customerName}
                  </span>
                  <span className="text-sm text-gray-500">
                    {new Date(review.createdAt).toLocaleDateString()}
                  </span>
                  {/* Assuming status and sentiment are not directly available in the new API response */}
                  {/* If they were, you would add them here */}
                  {getSentimentIcon(review.rating)}
                </div>

                {/* Review Content */}
                <p className="text-gray-700 mb-4 leading-relaxed text-lg">
                  {review.comment}
                </p>

                {/* Tags */}
                {/* Assuming tags are not directly available in the new API response */}
                {/* If they were, you would add them here */}
                <div className="flex flex-wrap gap-2 mb-4">
                  <Badge
                    variant="secondary"
                    className="bg-blue-50 text-blue-700 border-blue-200"
                  >
                    Rating: {review.rating}/5
                  </Badge>
                </div>

                {/* Response if exists */}
                {/* Assuming response is not directly available in the new API response */}
                {/* If it were, you would add it here */}
                {/*
                {review.response && (
                  <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded-lg mb-4">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-6 h-6 rounded-full bg-blue-500 flex items-center justify-center">
                        <span className="text-white text-xs font-bold">R</span>
                      </div>
                      <span className="font-semibold text-blue-900">
                        Restaurant Response
                      </span>
                    </div>
                    <p className="text-blue-800">{review.response}</p>
                  </div>
                )}
                */}

                {/* Action Bar */}
                <div className="border-t border-gray-100 pt-4 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 px-3 text-blue-500 hover:bg-blue-50"
                    >
                      <ThumbsUp className="h-4 w-4 mr-1" />
                      {/* Assuming helpful and notHelpful are not directly available in the new API response */}
                      {/* If they were, you would add them here */}
                      {/*
                      {review.helpful}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 px-3 text-blue-500 hover:bg-blue-50"
                      >
                        <ThumbsDown className="h-4 w-4 mr-1" />
                        {review.notHelpful}
                      </Button>
                      */}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 px-3 text-blue-500 hover:bg-blue-50"
                    >
                      <Share2 className="h-4 w-4 mr-1" />
                      Share
                    </Button>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 rounded-lg border-blue-100 bg-white shadow-sm hover:bg-blue-50 text-blue-700"
                    >
                      <Reply className="h-4 w-4 mr-2 text-blue-500" />
                      Reply
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 px-2 text-gray-500 hover:bg-gray-50"
                    >
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default ReviewsPage;
