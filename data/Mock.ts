// Revenue data for line chart (monthly revenue trends)
export const lchartData = [
  { month: "Jan", revenue: 12470, orders: 156 },
  { month: "Feb", revenue: 15890, orders: 203 },
  { month: "Mar", revenue: 14230, orders: 178 },
  { month: "Apr", revenue: 18950, orders: 234 },
  { month: "May", revenue: 16540, orders: 198 },
  { month: "Jun", revenue: 21340, orders: 267 },
];

// Sales distribution by category for donut chart
export const dchartData = [
  { category: "Main Course", sales: 4250, percentage: 35, color: "#3B82F6" },
  { category: "Appetizers", sales: 2840, percentage: 23, color: "#10B981" },
  { category: "Desserts", sales: 2130, percentage: 17, color: "#F59E0B" },
  { category: "Beverages", sales: 1890, percentage: 15, color: "#EF4444" },
  { category: "Salads", sales: 1030, percentage: 10, color: "#8B5CF6" },
];

// Daily orders for bar chart
export const bchartData = [
  { day: "Mon", orders: 45, revenue: 2340 },
  { day: "Tue", orders: 52, revenue: 2890 },
  { day: "Wed", orders: 38, revenue: 1980 },
  { day: "Thu", orders: 61, revenue: 3240 },
  { day: "Fri", orders: 78, revenue: 4120 },
  { day: "Sat", orders: 89, revenue: 4780 },
  { day: "Sun", orders: 67, revenue: 3560 },
];

// Legacy data for backward compatibility
export const legacyData = {
  desktop: 186,
  mobile: 80,
  visitors: 275,
  browser: "chrome",
};

// Mock order data for charts
import { OrderStatus, OrderType } from "@prisma/client";

export const mockOrders = [
  {
    id: "1",
    orderNumber: "ORD-001",
    status: OrderStatus.DELIVERED,
    orderType: OrderType.DINE_IN,
    subtotal: 45.0,
    deliveryCharge: 0,
    total: 45.0,
    customerName: "John Doe",
    customerEmail: "john@example.com",
    customerPhone: "+1234567890",
    deliveryAddress: "123 Main St",
    deliveryInstructions: "Extra cheese please",
    createdAt: new Date("2024-01-15"),
    updatedAt: new Date("2024-01-15"),
    businessId: "business-1",
    orderItems: [
      {
        id: "item-1",
        quantity: 2,
        price: 22.5,
        total: 45.0,
        orderId: "1",
        menuId: "menu-1",
        menu: {
          id: "menu-1",
          title: "Margherita Pizza",
          slug: "margherita-pizza",
          description: "Classic tomato and mozzarella",
          price: "22.50",
          image: "/pizza.jpg",
          isAvailable: true,
          preparationTime: 20,
          createdAt: new Date("2024-01-01"),
          updatedAt: new Date("2024-01-01"),
          businessId: "business-1",
          categories: [],
          orderItems: [],
        },
      },
    ],
  },
  {
    id: "2",
    orderNumber: "ORD-002",
    status: OrderStatus.DELIVERED,
    orderType: OrderType.DELIVERY,
    subtotal: 35.0,
    deliveryCharge: 5.0,
    total: 40.0,
    customerName: "Jane Smith",
    customerEmail: "jane@example.com",
    customerPhone: "+1234567891",
    deliveryAddress: "456 Oak Ave",
    deliveryInstructions: "Ring doorbell twice",
    createdAt: new Date("2024-02-15"),
    updatedAt: new Date("2024-02-15"),
    businessId: "business-1",
    orderItems: [
      {
        id: "item-2",
        quantity: 1,
        price: 35.0,
        total: 35.0,
        orderId: "2",
        menuId: "menu-2",
        menu: {
          id: "menu-2",
          title: "Pasta Carbonara",
          slug: "pasta-carbonara",
          description: "Creamy pasta with bacon",
          price: "35.00",
          image: "/pasta.jpg",
          isAvailable: true,
          preparationTime: 25,
          createdAt: new Date("2024-01-01"),
          updatedAt: new Date("2024-01-01"),
          businessId: "business-1",
          categories: [],
          orderItems: [],
        },
      },
    ],
  },
];
