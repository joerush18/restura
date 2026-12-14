"use client";

import { Card } from "@restura/components/ui/card";
import { Badge } from "@restura/components/ui/badge";
import { Button } from "@restura/components/ui/button";
import { Input } from "@restura/components/ui/input";
import {
  Star,
  MessageSquare,
  ThumbsUp,
  Reply,
  MoreVertical,
  Award,
  Heart,
  Users,
  Search,
  Share2,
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
          i < rating
            ? "text-chart-2 fill-current"
            : "text-muted-foreground/30"
        }`}
      />
    ));
  };

  const getSentimentIcon = (rating: number) => {
    if (rating >= 4) return <Smile className="h-4 w-4 text-primary" />;
    if (rating <= 2) return <Frown className="h-4 w-4 text-destructive" />;
    return <Meh className="h-4 w-4 text-chart-2" />;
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
      <div className="space-y-6">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Hero Section */}
      <div>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent text-accent-foreground">
              <Award className="h-6 w-6" aria-hidden />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">
                Customer Reviews
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Build trust and grow your business with customer feedback
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-center">
              <div className="flex items-center justify-center gap-1 mb-1">
                {getRatingStars(Math.round(reviewStats.averageRating))}
              </div>
              <p className="text-2xl font-bold text-foreground">
                {stats.averageRating}
              </p>
              <p className="text-sm text-muted-foreground">Average Rating</p>
            </div>
            <Button className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-soft">
              <MessageSquare className="h-4 w-4 mr-2" />
              Respond to All
            </Button>
          </div>
        </div>
      </div>

      {/* Enhanced Stats Cards */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        <Card className="p-5 transition-shadow hover:shadow-elevated">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                Total Reviews
              </p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">{stats.total}</p>
            </div>
            <Users className="h-10 w-10 shrink-0 rounded-xl p-2.5 bg-chart-3/10 text-chart-3" aria-hidden />
          </div>
        </Card>

        <Card className="p-5 transition-shadow hover:shadow-elevated">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                Positive
              </p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">{stats.positiveReviews}</p>
            </div>
            <Smile className="h-10 w-10 shrink-0 rounded-xl p-2.5 bg-accent text-accent-foreground" aria-hidden />
          </div>
        </Card>

        <Card className="p-5 transition-shadow hover:shadow-elevated">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Neutral</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">{stats.neutralReviews}</p>
            </div>
            <Meh className="h-10 w-10 shrink-0 rounded-xl p-2.5 bg-chart-2/10 text-chart-2" aria-hidden />
          </div>
        </Card>

        <Card className="p-5 transition-shadow hover:shadow-elevated">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                Negative
              </p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">{stats.negativeReviews}</p>
            </div>
            <Frown className="h-10 w-10 shrink-0 rounded-xl p-2.5 bg-destructive/10 text-destructive" aria-hidden />
          </div>
        </Card>

        <Card className="p-5 transition-shadow hover:shadow-elevated">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                Satisfaction
              </p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">
                {stats.total > 0
                  ? Math.round((stats.positiveReviews / stats.total) * 100)
                  : 0}
                %
              </p>
            </div>
            <Heart className="h-10 w-10 shrink-0 rounded-xl p-2.5 bg-chart-4/10 text-chart-4" aria-hidden />
          </div>
        </Card>

        <Card className="p-5 transition-shadow hover:shadow-elevated">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Avg Rating</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">{stats.averageRating}</p>
            </div>
            <Star className="h-10 w-10 shrink-0 rounded-xl p-2.5 bg-chart-5/10 text-chart-5" aria-hidden />
          </div>
        </Card>
      </div>

      {/* Search and Filter */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Search reviews..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10"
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
          <Card className="p-12 bg-card border border-border shadow-soft rounded-lg text-center">
            <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
              <MessageSquare className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="text-xl font-semibold text-foreground mb-2">
              No reviews found
            </h3>
            <p className="text-muted-foreground">
              Try adjusting your search or filter criteria.
            </p>
          </Card>
        )}
        {filteredReviews.map((review) => (
          <Card
            key={review.id}
            className="p-8 bg-card border border-border shadow-soft rounded-lg hover:shadow-elevated transition-shadow"
          >
            <div className="flex items-start justify-between gap-6">
              {/* Enhanced Avatar */}
              <div className="flex-shrink-0">
                <div className="relative">
                  <div className="w-16 h-16 rounded-full bg-primary flex items-center justify-center text-xl font-bold text-primary-foreground shadow-soft">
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
                  <span className="font-semibold text-foreground text-lg">
                    {review.customerName}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    {new Date(review.createdAt).toLocaleDateString()}
                  </span>
                  {/* Assuming status and sentiment are not directly available in the new API response */}
                  {/* If they were, you would add them here */}
                  {getSentimentIcon(review.rating)}
                </div>

                {/* Review Content */}
                <p className="text-foreground mb-4 leading-relaxed text-lg">
                  {review.comment}
                </p>

                {/* Tags */}
                {/* Assuming tags are not directly available in the new API response */}
                {/* If they were, you would add them here */}
                <div className="flex flex-wrap gap-2 mb-4">
                  <Badge
                    variant="secondary"
                    className="bg-primary/10 text-primary border-primary/20"
                  >
                    Rating: {review.rating}/5
                  </Badge>
                </div>

                {/* Response if exists */}
                {/* Assuming response is not directly available in the new API response */}
                {/* If it were, you would add it here */}
                {/*
                {review.response && (
                  <div className="bg-primary/5 border-l-4 border-primary p-4 rounded-lg mb-4">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center">
                        <span className="text-primary-foreground text-xs font-bold">R</span>
                      </div>
                      <span className="font-semibold text-primary">
                        Restaurant Response
                      </span>
                    </div>
                    <p className="text-primary">{review.response}</p>
                  </div>
                )}
                */}

                {/* Action Bar */}
                <div className="border-t border-border pt-4 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 px-3 text-primary hover:bg-primary/10"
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
                        className="h-8 px-3 text-primary hover:bg-primary/10"
                      >
                        <ThumbsDown className="h-4 w-4 mr-1" />
                        {review.notHelpful}
                      </Button>
                      */}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 px-3 text-primary hover:bg-primary/10"
                    >
                      <Share2 className="h-4 w-4 mr-1" />
                      Share
                    </Button>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 rounded-lg border-border bg-card shadow-soft hover:bg-primary/5 text-primary"
                    >
                      <Reply className="h-4 w-4 mr-2 text-primary" />
                      Reply
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 px-2 text-muted-foreground hover:bg-muted"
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
