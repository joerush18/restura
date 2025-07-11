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
