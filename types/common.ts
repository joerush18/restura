// Common types used across the application
import type { ICategory } from "./menu";

export interface IMenuItem {
  id: string;
  title: string;
  description: string;
  price: string;
  image?: string;
  preparationTime: number;
  isAvailable: boolean;
  categories: ICategory[];
}

export interface IChartData {
  month?: string;
  day?: string;
  revenue: number;
  orders: number;
  category?: string;
  sales?: number;
  percentage?: number;
  color?: string;
}

export interface IAnalyticsData {
  revenue: {
    current: number;
    previous: number;
    change: number;
    trend: "up" | "down";
  };
  orders: {
    current: number;
    previous: number;
    change: number;
    trend: "up" | "down";
  };
  customers: {
    current: number;
    previous: number;
    change: number;
    trend: "up" | "down";
  };
  rating: {
    current: number;
    previous: number;
    change: number;
    trend: "up" | "down";
  };
}

export interface IReviewStats {
  total: number;
  averageRating: number;
}

export interface IBusinessStats {
  totalCategories: number;
  activeCategories: number;
  categoriesWithItems: number;
  emptyCategories: number;
  totalMenuItems: number;
  totalOrders: number;
  totalRevenue: number;
  averageRating: number;
}
