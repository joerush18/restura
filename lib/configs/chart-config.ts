import { ChartConfig } from "@restura/components/ui/chart";

// Modern chart configuration with restaurant-relevant colors
export const bchartConfig = {
  orders: {
    label: "Daily Orders",
    color: "#3B82F6", // Blue
  },
  revenue: {
    label: "Daily Revenue",
    color: "#10B981", // Green
  },
} satisfies ChartConfig;

export const dchartConfig = {
  sales: {
    label: "Sales",
  },
  "Main Course": {
    label: "Main Course",
    color: "#3B82F6", // Blue
  },
  Appetizers: {
    label: "Appetizers",
    color: "#10B981", // Green
  },
  Desserts: {
    label: "Desserts",
    color: "#F59E0B", // Amber
  },
  Beverages: {
    label: "Beverages",
    color: "#EF4444", // Red
  },
  Salads: {
    label: "Salads",
    color: "#8B5CF6", // Purple
  },
} satisfies ChartConfig;

export const lchartConfig = {
  revenue: {
    label: "Revenue",
    color: "#3B82F6", // Blue
  },
  orders: {
    label: "Orders",
    color: "#10B981", // Green
  },
} satisfies ChartConfig;

// Legacy config for backward compatibility
export const legacyConfig = {
  desktop: {
    label: "Desktop",
    color: "hsl(var(--chart-1))",
  },
  mobile: {
    label: "Mobile",
    color: "hsl(var(--chart-2))",
  },
  visitors: {
    label: "Visitors",
  },
  chrome: {
    label: "Chrome",
    color: "hsl(var(--chart-1))",
  },
  safari: {
    label: "Safari",
    color: "hsl(var(--chart-2))",
  },
  firefox: {
    label: "Firefox",
    color: "hsl(var(--chart-3))",
  },
  edge: {
    label: "Edge",
    color: "hsl(var(--chart-4))",
  },
  other: {
    label: "Other",
    color: "hsl(var(--chart-5))",
  },
} satisfies ChartConfig;
