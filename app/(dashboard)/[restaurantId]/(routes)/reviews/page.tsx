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
} from "lucide-react";
import React from "react";

// Mock review data
const mockReviews = [
  {
    id: 1,
    customerName: "Sarah Johnson",
    rating: 5,
    date: "2024-01-15",
    comment:
      "Amazing food and excellent service! The pasta was perfectly cooked and the atmosphere was wonderful. Will definitely come back again.",
    status: "published",
    helpful: 12,
    notHelpful: 2,
  },
  {
    id: 2,
    customerName: "Mike Chen",
    rating: 4,
    date: "2024-01-14",
    comment:
      "Great restaurant with delicious food. The staff was friendly and the portions were generous. Only giving 4 stars because the wait time was a bit long.",
    status: "published",
    helpful: 8,
    notHelpful: 1,
  },
  {
    id: 3,
    customerName: "Emily Rodriguez",
    rating: 5,
    date: "2024-01-13",
    comment:
      "Absolutely loved everything! The dessert was to die for and the wine pairing was perfect. Highly recommend the chef's special.",
    status: "pending",
    helpful: 15,
    notHelpful: 0,
  },
  {
    id: 4,
    customerName: "David Kim",
    rating: 3,
    date: "2024-01-12",
    comment:
      "Food was okay but the service was slow. The restaurant was quite busy which might explain the delays. Food quality was decent.",
    status: "published",
    helpful: 5,
    notHelpful: 3,
  },
  {
    id: 5,
    customerName: "Lisa Thompson",
    rating: 5,
    date: "2024-01-11",
    comment:
      "Best Italian restaurant in the area! Authentic flavors and cozy atmosphere. The tiramisu was incredible. Can't wait to return!",
    status: "published",
    helpful: 20,
    notHelpful: 1,
  },
];

const ReviewsPage = () => {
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

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      published: { color: "bg-green-100 text-green-800", text: "Published" },
      pending: { color: "bg-yellow-100 text-yellow-800", text: "Pending" },
      rejected: { color: "bg-red-100 text-red-800", text: "Rejected" },
    };

    const config =
      statusConfig[status as keyof typeof statusConfig] ||
      statusConfig.published;

    return <Badge className={config.color}>{config.text}</Badge>;
  };

  return (
    <div className="space-y-12 pb-16 min-h-screen">
      {/* Reviews Header with Stats */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 mb-4">
        <div>
          <Heading
            title="Customer Reviews"
            subtitle="Manage and respond to customer feedback"
          />
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1">{getRatingStars(4)}</div>
            <span className="text-sm text-gray-600">4.2 average rating</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="rounded-lg border-blue-100 bg-white shadow-sm hover:bg-blue-50 text-blue-700"
          >
            <MessageSquare className="h-4 w-4 mr-2 text-blue-500" />
            Respond to All
          </Button>
        </div>
      </div>

      {/* Review Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="p-6 bg-white border border-gray-100 shadow-sm rounded-xl text-center">
          <div className="text-2xl font-bold text-gray-900">156</div>
          <div className="text-sm text-gray-600">Total Reviews</div>
        </Card>
        <Card className="p-6 bg-white border border-gray-100 shadow-sm rounded-xl text-center">
          <div className="text-2xl font-bold text-blue-600">142</div>
          <div className="text-sm text-gray-600">Published</div>
        </Card>
        <Card className="p-6 bg-white border border-gray-100 shadow-sm rounded-xl text-center">
          <div className="text-2xl font-bold text-blue-400">8</div>
          <div className="text-sm text-gray-600">Pending</div>
        </Card>
        <Card className="p-6 bg-white border border-gray-100 shadow-sm rounded-xl text-center">
          <div className="text-2xl font-bold text-blue-300">6</div>
          <div className="text-sm text-gray-600">Rejected</div>
        </Card>
      </div>

      {/* Reviews List */}
      <div className="space-y-8 mt-12">
        {mockReviews.map((review) => (
          <Card
            key={review.id}
            className="p-8 bg-white border border-gray-100 shadow-sm rounded-2xl"
          >
            <div className="flex items-start justify-between gap-6">
              {/* Avatar/Initials */}
              <div className="flex-shrink-0 w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center text-xl font-bold text-blue-500 mr-4 border border-blue-100">
                {review.customerName
                  .split(" ")
                  .map((n: string) => n[0])
                  .join("")
                  .slice(0, 2)}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <div className="flex items-center gap-1">
                    {Array.from({ length: 5 }, (_, i) => (
                      <Star
                        key={i}
                        className={`h-5 w-5 ${
                          i < review.rating
                            ? "text-blue-500 fill-current"
                            : "text-gray-200"
                        }`}
                      />
                    ))}
                  </div>
                  <span className="font-semibold text-gray-900">
                    {review.customerName}
                  </span>
                  <span className="text-sm text-gray-500">
                    {new Date(review.date).toLocaleDateString()}
                  </span>
                  {getStatusBadge(review.status)}
                </div>
                <p className="text-gray-700 mb-4 leading-relaxed">
                  {review.comment}
                </p>
                <div className="border-t border-gray-100 pt-4 mt-2 flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 px-2 text-blue-500"
                    >
                      <ThumbsUp className="h-4 w-4 mr-1" />
                      {review.helpful}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 px-2 text-blue-500"
                    >
                      <ThumbsDown className="h-4 w-4 mr-1" />
                      {review.notHelpful}
                    </Button>
                  </div>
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
                    className="h-8 px-2 text-blue-500"
                  >
                    <MoreVertical className="h-4 w-4" />
                  </Button>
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
