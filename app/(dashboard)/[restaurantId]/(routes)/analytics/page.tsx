import Heading from "@restura/components/custom/Heading";
import { Card } from "@restura/components/ui/card";
import { Badge } from "@restura/components/ui/badge";
import { Button } from "@restura/components/ui/button";
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Star,
  Calendar,
  Target,
  Award,
  Receipt,
  UserCheck,
  Download,
} from "lucide-react";
import React from "react";
import { LChart } from "@restura/components/dashboard/home/Charts/LineChart";
import { DChart } from "@restura/components/dashboard/home/Charts/DonutChart";
import { mockOrders } from "@restura/data/Mock";
import { IOrder } from "@restura/types";

const AnalyticsPage = () => {
  const orders: IOrder[] = mockOrders;

  const analyticsData = {
    revenue: {
      current: 45230,
      previous: 38940,
      change: 16.1,
      trend: "up",
    },
    orders: {
      current: 324,
      previous: 298,
      change: 8.7,
      trend: "up",
    },
    customers: {
      current: 156,
      previous: 142,
      change: 9.9,
      trend: "up",
    },
    rating: {
      current: 4.6,
      previous: 4.4,
      change: 4.5,
      trend: "up",
    },
  };

  const topMenuItems = [
    { name: "Margherita Pizza", sales: 89, revenue: 2670, rating: 4.8 },
    { name: "Pasta Carbonara", sales: 67, revenue: 2010, rating: 4.6 },
    { name: "Tiramisu", sales: 54, revenue: 810, rating: 4.9 },
    { name: "Caesar Salad", sales: 43, revenue: 645, rating: 4.4 },
    { name: "Garlic Bread", sales: 38, revenue: 190, rating: 4.3 },
  ];

  const customerInsights = [
    {
      metric: "Average Order Value",
      value: "$45.20",
      change: "+12.5%",
      trend: "up",
    },
    {
      metric: "Customer Retention",
      value: "78%",
      change: "+5.2%",
      trend: "up",
    },
    {
      metric: "Peak Hours",
      value: "7-9 PM",
      change: "Consistent",
      trend: "neutral",
    },
    {
      metric: "Popular Day",
      value: "Saturday",
      change: "Weekend favorite",
      trend: "neutral",
    },
  ];

  return (
    <div className="space-y-12 pb-16 min-h-screen">
      {/* Analytics Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 mb-4">
        <div>
          <Heading
            title="Analytics Dashboard"
            subtitle="Comprehensive insights into your restaurant performance"
          />
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            className="rounded-lg border-border bg-card shadow-soft hover:bg-primary/5 text-primary"
          >
            <Calendar className="h-4 w-4 mr-2 text-primary" />
            Last 30 Days
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="rounded-lg border-border bg-card shadow-soft hover:bg-primary/5 text-primary"
          >
            <Download className="h-4 w-4 mr-2 text-primary" />
            Export Report
          </Button>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="p-6 bg-card border border-border shadow-soft rounded-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                Total Revenue
              </p>
              <p className="text-2xl font-bold text-foreground">
                ${analyticsData.revenue.current.toLocaleString()}
              </p>
            </div>
            <div className="p-3 bg-primary/10 rounded-lg">
              <DollarSign className="h-6 w-6 text-primary" />
            </div>
          </div>
          <div className="flex items-center gap-2 mt-2">
            {analyticsData.revenue.trend === "up" ? (
              <TrendingUp className="h-4 w-4 text-primary" />
            ) : (
              <TrendingDown className="h-4 w-4 text-destructive" />
            )}
            <span
              className={`text-sm font-medium ${
                analyticsData.revenue.trend === "up"
                  ? "text-primary"
                  : "text-destructive"
              }`}
            >
              +{analyticsData.revenue.change}%
            </span>
            <span className="text-sm text-muted-foreground">
              vs last month
            </span>
          </div>
        </Card>
        <Card className="p-6 bg-card border border-border shadow-soft rounded-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                Total Orders
              </p>
              <p className="text-2xl font-bold text-foreground">
                {analyticsData.orders.current}
              </p>
            </div>
            <div className="p-3 bg-primary/10 rounded-lg">
              <Receipt className="h-6 w-6 text-primary" />
            </div>
          </div>
          <div className="flex items-center gap-2 mt-2">
            {analyticsData.orders.trend === "up" ? (
              <TrendingUp className="h-4 w-4 text-primary" />
            ) : (
              <TrendingDown className="h-4 w-4 text-destructive" />
            )}
            <span
              className={`text-sm font-medium ${
                analyticsData.orders.trend === "up"
                  ? "text-primary"
                  : "text-destructive"
              }`}
            >
              +{analyticsData.orders.change}%
            </span>
            <span className="text-sm text-muted-foreground">
              vs last month
            </span>
          </div>
        </Card>
        <Card className="p-6 bg-card border border-border shadow-soft rounded-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                New Customers
              </p>
              <p className="text-2xl font-bold text-foreground">
                {analyticsData.customers.current}
              </p>
            </div>
            <div className="p-3 bg-primary/10 rounded-lg">
              <UserCheck className="h-6 w-6 text-primary" />
            </div>
          </div>
          <div className="flex items-center gap-2 mt-2">
            {analyticsData.customers.trend === "up" ? (
              <TrendingUp className="h-4 w-4 text-primary" />
            ) : (
              <TrendingDown className="h-4 w-4 text-destructive" />
            )}
            <span
              className={`text-sm font-medium ${
                analyticsData.customers.trend === "up"
                  ? "text-primary"
                  : "text-destructive"
              }`}
            >
              +{analyticsData.customers.change}%
            </span>
            <span className="text-sm text-muted-foreground">
              vs last month
            </span>
          </div>
        </Card>
        <Card className="p-6 bg-card border border-border shadow-soft rounded-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                Average Rating
              </p>
              <p className="text-2xl font-bold text-foreground">
                {analyticsData.rating.current}
              </p>
            </div>
            <div className="p-3 bg-primary/10 rounded-lg">
              <Star className="h-6 w-6 text-primary" />
            </div>
          </div>
          <div className="flex items-center gap-2 mt-2">
            {analyticsData.rating.trend === "up" ? (
              <TrendingUp className="h-4 w-4 text-primary" />
            ) : (
              <TrendingDown className="h-4 w-4 text-destructive" />
            )}
            <span
              className={`text-sm font-medium ${
                analyticsData.rating.trend === "up"
                  ? "text-primary"
                  : "text-destructive"
              }`}
            >
              +{analyticsData.rating.change}%
            </span>
            <span className="text-sm text-muted-foreground">
              vs last month
            </span>
          </div>
        </Card>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-12">
        <Card className="p-8 bg-card border border-border shadow-soft rounded-lg">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-foreground">
              Revenue Trends
            </h3>
            <Badge variant="secondary" className="bg-primary/10 text-primary">
              Monthly
            </Badge>
          </div>
          <div className="h-64">
            <LChart orders={orders} />
          </div>
        </Card>
        <Card className="p-8 bg-card border border-border shadow-soft rounded-lg">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-foreground">
              Sales Distribution
            </h3>
            <Badge variant="secondary" className="bg-primary/10 text-primary">
              By Category
            </Badge>
          </div>
          <div className="h-64">
            <DChart orders={orders} />
          </div>
        </Card>
      </div>

      {/* Detailed Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-12">
        {/* Top Menu Items */}
        <Card className="p-8 bg-card border border-border shadow-soft rounded-lg">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-foreground">
              Top Performing Items
            </h3>
            <Button
              variant="outline"
              size="sm"
              className="rounded-lg border-border bg-card shadow-soft hover:bg-primary/5 text-primary"
            >
              View All
            </Button>
          </div>
          <div className="space-y-4">
            {topMenuItems.map((item, index) => (
              <div
                key={`menu-item-${item.name || index}`}
                className="flex items-center justify-between p-3 bg-muted rounded-lg"
              >
                <div className="flex-1">
                  <p className="font-medium text-foreground">{item.name}</p>
                  <div className="flex items-center gap-4 mt-1">
                    <span className="text-sm text-muted-foreground">
                      {item.sales} sold
                    </span>
                    <span className="text-sm text-muted-foreground">
                      ${item.revenue}
                    </span>
                    <div className="flex items-center gap-1">
                      <Star className="h-3 w-3 text-chart-2 fill-current" />
                      <span className="text-sm text-muted-foreground">
                        {item.rating}
                      </span>
                    </div>
                  </div>
                </div>
                <Badge
                  variant="outline"
                  className="bg-card text-primary border-primary/20"
                >
                  #{index + 1}
                </Badge>
              </div>
            ))}
          </div>
        </Card>
        {/* Customer Insights */}
        <Card className="p-8 bg-card border border-border shadow-soft rounded-lg">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-foreground">
              Customer Insights
            </h3>
            <Button
              variant="outline"
              size="sm"
              className="rounded-lg border-border bg-card shadow-soft hover:bg-primary/5 text-primary"
            >
              View Details
            </Button>
          </div>
          <div className="space-y-4">
            {customerInsights.map((insight, index) => (
              <div
                key={`insight-${index + 1}`}
                className="flex items-center justify-between p-3 bg-muted rounded-lg"
              >
                <div>
                  <p className="font-medium text-foreground">
                    {insight.metric}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {insight.change}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-foreground">
                    {insight.value}
                  </p>
                  <div className="flex items-center gap-1">
                    {insight.trend === "up" ? (
                      <TrendingUp className="h-3 w-3 text-primary" />
                    ) : insight.trend === "down" ? (
                      <TrendingDown className="h-3 w-3 text-destructive" />
                    ) : (
                      <div className="h-3 w-3 bg-border rounded-full" />
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Performance Goals */}
      <Card className="p-8 bg-card border border-border shadow-soft rounded-lg mt-12">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-foreground">
            Performance Goals
          </h3>
          <Button
            variant="outline"
            size="sm"
            className="rounded-lg border-border bg-card shadow-soft hover:bg-primary/5 text-primary"
          >
            Set Goals
          </Button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center p-4 bg-primary/5 rounded-lg">
            <Target className="h-8 w-8 text-primary mx-auto mb-2" />
            <h4 className="font-semibold text-foreground">Revenue Goal</h4>
            <p className="text-2xl font-bold text-primary">$50,000</p>
            <p className="text-sm text-muted-foreground">90% achieved</p>
          </div>
          <div className="text-center p-4 bg-primary/5 rounded-lg">
            <Award className="h-8 w-8 text-primary mx-auto mb-2" />
            <h4 className="font-semibold text-foreground">Customer Goal</h4>
            <p className="text-2xl font-bold text-primary">200</p>
            <p className="text-sm text-muted-foreground">78% achieved</p>
          </div>
          <div className="text-center p-4 bg-primary/5 rounded-lg">
            <Star className="h-8 w-8 text-primary mx-auto mb-2" />
            <h4 className="font-semibold text-foreground">Rating Goal</h4>
            <p className="text-2xl font-bold text-primary">4.8</p>
            <p className="text-sm text-muted-foreground">96% achieved</p>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default AnalyticsPage;
