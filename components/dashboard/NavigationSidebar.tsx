"use client";

import {
  BarChart3,
  Calendar,
  ChefHat,
  FileImage,
  FolderOpen,
  Home,
  LineChart,
  MessageSquare,
  Settings,
  ShoppingBag,
  Star,
  Users,
  Utensils,
  Zap,
  Search,
  Plus,
  Bell,
  TrendingUp,
  Clock,
  CheckCircle,
  AlertCircle,
  Crown,
  Sparkles,
  Menu,
  X,
  ChevronRight,
  ChevronDown,
  Palette,
  Heart,
  Gift,
  Target,
  Award,
  Coffee,
  Pizza,
  IceCream,
  Wine,
  Music,
  Camera,
  PenTool,
  BookOpen,
  Shield,
  Key,
  Globe,
  Wifi,
  Battery,
  LayoutDashboard,
  Receipt,
  BookOpenCheck,
  BarChart,
  Tags,
  Image as ImageIcon,
  FileText,
  User,
  Users2,
  Activity,
  PieChart,
  LineChart as LineChartIcon,
  Crown as CrownIcon,
} from "lucide-react";
import React, { useState, useEffect } from "react";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@restura/components/ui/accordion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@restura/lib/utils";
import "@restura/components/styles/customize.css";
import { Business } from "@prisma/client";
import { Sidebar, SidebarContent, SidebarHeader } from "../ui/sidebar";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { Input } from "../ui/input";
import CreateMenuForm from "@restura/components/dashboard/menu/CreateMenuForm";
import { Modal } from "@restura/components/ui/modal";
import prismadb from "@restura/lib/prismadb";
import { useRouter } from "next/navigation";
import { getOrdersByBusiness } from "@restura/actions/order/action";
import { OrderStatus } from "@prisma/client";

interface NavigationItem {
  label: string;
  href?: string;
  icon?: React.ReactNode;
  children?: NavigationItem[];
  badge?: string;
  notification?: boolean;
  iconGradient?: string;
  premium?: boolean;
}

interface Order {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  total: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryAddress: string;
  deliveryInstructions?: string;
  createdAt: Date;
  orderItems: Array<{
    id: string;
    quantity: number;
    price: number;
    total: number;
    menu: {
      id: string;
      title: string;
      price: string;
    };
  }>;
}

const NavigationSidebar = ({ business }: { business: Business }) => {
  const businessId = business.id;
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  // Debug: log businessId and orders in sidebar
  console.log("Sidebar businessId", businessId);
  console.log("Sidebar orders", orders);

  // Fetch orders for real-time data
  useEffect(() => {
    const fetchOrders = async () => {
      if (!businessId) return;

      try {
        setLoading(true);
        const fetchedOrders = await getOrdersByBusiness(businessId);
        setOrders(fetchedOrders as Order[]);
      } catch (error) {
        console.error("Failed to fetch orders:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, [businessId]);

  // Calculate real statistics
  const pendingOrders = orders.filter(
    (order) => order.status === "PENDING"
  ).length;
  const todayOrders = orders.filter((order) => {
    const orderDate = new Date(order.createdAt);
    const today = new Date();
    return orderDate.toDateString() === today.toDateString();
  }).length;

  // Create dynamic nav items with real data
  const getNavItems = (): NavigationItem[] => [
    {
      label: "Dashboard",
      href: "",
      icon: <LayoutDashboard className="h-5 w-5" />,
      iconGradient: "from-blue-500 to-indigo-600",
    },
    {
      label: "Orders",
      href: "orders",
      icon: <Receipt className="h-5 w-5" />,
      badge: loading ? "..." : pendingOrders.toString(),
      notification: pendingOrders > 0,
      iconGradient: "from-green-500 to-emerald-600",
    },
    {
      label: "Bookings",
      href: "bookings",
      icon: <Calendar className="h-5 w-5" />,
      badge: "0", // Will be updated when booking system is implemented
      iconGradient: "from-purple-500 to-violet-600",
    },
    {
      label: "Reviews",
      href: "reviews",
      icon: <Star className="h-5 w-5" />,
      badge: "0", // Will be updated when review system is implemented
      iconGradient: "from-yellow-500 to-orange-500",
    },
    {
      label: "Messages",
      href: "messages",
      icon: <MessageSquare className="h-5 w-5" />,
      badge: "0", // Will be updated when messaging system is implemented
      notification: false,
      iconGradient: "from-purple-500 to-pink-600",
      premium: true,
    },
    {
      label: "Notifications",
      href: "notifications",
      icon: <Bell className="h-5 w-5" />,
      badge: loading ? "..." : pendingOrders.toString(),
      notification: pendingOrders > 0,
      iconGradient: "from-orange-500 to-red-500",
    },
    {
      label: "Analytics",
      href: "analytics",
      icon: <BarChart className="h-5 w-5" />,
      iconGradient: "from-cyan-500 to-blue-600",
      premium: true,
    },
    {
      label: "Content",
      href: "contents",
      icon: <Palette className="h-5 w-5" />,
      iconGradient: "from-pink-500 to-rose-600",
      children: [
        {
          label: "Categories",
          href: "categories",
          icon: <Tags className="h-4 w-4" />,
          iconGradient: "from-orange-500 to-red-500",
        },
        {
          label: "Menues",
          href: "menues",
          icon: <Utensils className="h-4 w-4" />,
          badge: "New",
          iconGradient: "from-green-500 to-teal-500",
        },
        {
          label: "Gallery",
          href: "gallery",
          icon: <ImageIcon className="h-4 w-4" />,
          iconGradient: "from-purple-500 to-indigo-500",
          premium: true,
        },
        {
          label: "Blogs",
          href: "blogs",
          icon: <FileText className="h-4 w-4" />,
          iconGradient: "from-blue-500 to-cyan-500",
          premium: true,
        },
      ],
    },
    {
      label: "Settings",
      href: "",
      icon: <Settings className="h-5 w-5" />,
      iconGradient: "from-gray-600 to-gray-700",
      children: [
        {
          label: "Profile",
          icon: <User className="h-4 w-4" />,
          href: "profile",
          iconGradient: "from-blue-500 to-indigo-500",
        },
        {
          label: "User and teams",
          icon: <Users2 className="h-4 w-4" />,
          href: "roles",
          iconGradient: "from-yellow-500 to-orange-500",
          premium: true,
        },
      ],
    },
  ];

  const navItems = getNavItems();

  return (
    <Sidebar className="border-r border-gray-200 bg-white shadow-lg">
      <SidebarHeader>
        <div className="px-6 py-6 border-b border-gray-100 bg-white">
          <div className="flex items-center space-x-3">
            {business.logo ? (
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-primary/40 rounded-full blur-sm"></div>
                <img
                  src={business.logo}
                  alt={business.name || "Restaurant"}
                  className="relative h-12 w-12 rounded-full object-cover border-2 border-white shadow-lg"
                />
              </div>
            ) : (
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-primary/40 rounded-full blur-sm"></div>
                <div className="relative h-12 w-12 rounded-full bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center border-2 border-white shadow-lg">
                  <span className="text-white font-bold text-lg">
                    {(business.name || "R").charAt(0).toUpperCase()}
                  </span>
                </div>
              </div>
            )}
            <div className="flex-1 min-w-0">
              <h2 className="text-lg font-semibold text-gray-900 truncate">
                {business.name || "Restaurant"}
              </h2>
              <p className="text-sm text-gray-500 truncate">
                {business.address || "Restaurant Dashboard"}
              </p>
            </div>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <div className="py-6 px-4 space-y-6">
          {/* Quick Actions */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                Quick Actions
              </h3>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Button
                size="sm"
                className="h-8 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white shadow-sm"
              >
                <Plus className="h-3 w-3 mr-1" />
                New Order
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="h-8 border-gray-200 hover:bg-gradient-to-r hover:from-orange-500 hover:to-red-500 hover:text-white hover:border-transparent transition-all duration-200"
                onClick={() => router.push(`/${businessId}/create_menu`)}
              >
                <ChefHat className="h-3 w-3 mr-1" />
                Add Menu
              </Button>
            </div>
          </div>

          {/* Navigation */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                Navigation
              </h3>
            </div>
            <Accordion
              type="single"
              className="w-full space-y-1"
              collapsible
              defaultValue="navItem_0_Dashboard"
            >
              {navItems.map((item, index) => {
                if (item.children) {
                  return (
                    <NavItem
                      businessId={businessId}
                      index={index}
                      item={item}
                      key={`navItems_${index}_${item.label}`}
                    />
                  );
                }
                return (
                  <NoChildrenNavItem
                    businessId={businessId}
                    item={item}
                    key={`navItems_${index}_${item.label}`}
                  />
                );
              })}
            </Accordion>
          </div>

          {/* Status Overview */}
          <div className="space-y-3 pt-6 border-t border-gray-100">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                Status
              </h3>
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg border border-green-200">
                <div className="flex items-center space-x-2">
                  <div className="p-1 bg-gradient-to-r from-green-500 to-emerald-600 rounded-full">
                    <CheckCircle className="h-3 w-3 text-white" />
                  </div>
                  <span className="text-xs font-medium text-green-700">
                    System Online
                  </span>
                </div>
                <Badge
                  variant="secondary"
                  className="bg-green-100 text-green-700 text-xs border-green-200"
                >
                  Active
                </Badge>
              </div>
              <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg border border-blue-200">
                <div className="flex items-center space-x-2">
                  <div className="p-1 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full">
                    <Clock className="h-3 w-3 text-white" />
                  </div>
                  <span className="text-xs font-medium text-blue-700">
                    Pending Orders
                  </span>
                </div>
                <Badge
                  variant="secondary"
                  className="bg-blue-100 text-blue-700 text-xs border-blue-200"
                >
                  {loading ? "..." : pendingOrders}
                </Badge>
              </div>
              <div className="flex items-center justify-between p-3 bg-orange-50 rounded-lg border border-orange-200">
                <div className="flex items-center space-x-2">
                  <div className="p-1 bg-gradient-to-r from-orange-500 to-red-500 rounded-full">
                    <Activity className="h-3 w-3 text-white" />
                  </div>
                  <span className="text-xs font-medium text-orange-700">
                    Today&apos;s Orders
                  </span>
                </div>
                <Badge
                  variant="secondary"
                  className="bg-orange-100 text-orange-700 text-xs border-orange-200"
                >
                  {loading ? "..." : todayOrders}
                </Badge>
              </div>
            </div>
          </div>
        </div>
      </SidebarContent>
    </Sidebar>
  );
};

export default NavigationSidebar;

const NavItem = ({
  item,
  index,
  businessId,
}: {
  item: NavigationItem;
  index: number;
  businessId: string;
}) => {
  const pathName = usePathname();
  const pathSegments = pathName.split("/");
  const currentPath = pathSegments[2] ?? "";

  // Check if any child item is active
  const hasActiveChild = item.children?.some((child) => {
    if (child.children) {
      return child.children.some(
        (grandChild) => grandChild.href === currentPath
      );
    }
    return child.href === currentPath;
  });

  const isParentActive = hasActiveChild;

  return (
    <AccordionItem
      value={`navItem_${index}_${item.label}`}
      className="border-none"
    >
      <AccordionTrigger
        className={cn(
          "px-3 py-2.5 rounded-lg hover:bg-gray-100 border border-transparent hover:border-gray-200 flex items-center transition-all duration-200 group",
          item.premium && "opacity-60 cursor-not-allowed",
          isParentActive &&
            "bg-gradient-to-r from-primary to-primary/90 text-white shadow-md [&>svg]:text-white"
        )}
      >
        <div className="flex items-center space-x-3 flex-1">
          <div
            className={cn(
              "p-2 rounded-lg transition-all duration-200",
              isParentActive
                ? "bg-white/20 shadow-md"
                : item.iconGradient
                ? `bg-gradient-to-br ${item.iconGradient} shadow-md`
                : "bg-primary/10 group-hover:bg-primary/20"
            )}
          >
            <div className={isParentActive ? "text-white" : "text-white"}>
              {item.icon}
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <p
              className={cn(
                "font-medium text-sm",
                isParentActive
                  ? "text-white"
                  : "text-gray-700 group-hover:text-gray-900"
              )}
            >
              {item.label}
            </p>
            {item.premium && <CrownIcon className="h-3 w-3 text-yellow-500" />}
          </div>
          {item.badge && (
            <Badge
              variant="secondary"
              className={cn(
                "ml-auto text-xs",
                isParentActive
                  ? "bg-white/20 text-white"
                  : "bg-gradient-to-r from-gray-100 to-gray-200"
              )}
            >
              {item.badge}
            </Badge>
          )}
          {item.notification && (
            <div className="ml-auto w-2 h-2 bg-gradient-to-r from-red-500 to-pink-500 rounded-full animate-pulse"></div>
          )}
        </div>
      </AccordionTrigger>
      {item.children ? (
        <AccordionContent className="px-2 pt-1 space-y-1">
          {item?.children.map((child, childIndex) => {
            if (child.children) {
              return (
                <NavItem
                  businessId={businessId}
                  index={childIndex}
                  item={child}
                  key={`${childIndex}_${child.label}_${childIndex}`}
                />
              );
            }
            return (
              <NoChildrenNavItem
                businessId={businessId}
                item={child}
                key={`navItems_${childIndex}_${child.label}`}
              />
            );
          })}
        </AccordionContent>
      ) : null}
    </AccordionItem>
  );
};

const NoChildrenNavItem = ({
  item,
  businessId,
}: {
  item: NavigationItem;
  businessId: string;
}) => {
  const pathName = usePathname();
  const pathSegments = pathName.split("/");
  const currentPath = pathSegments[2] ?? "";
  const isActive =
    currentPath === item.href || (currentPath === "" && item.href === "");

  return (
    <Link
      href={item.premium ? "#" : `/${businessId}/${item.href}`}
      className={cn(
        "px-3 py-2.5 rounded-lg flex items-center space-x-3 transition-all duration-200 group relative",
        isActive
          ? "bg-gradient-to-r from-primary to-primary/90 text-white shadow-md"
          : "text-gray-600 hover:text-gray-900 hover:bg-gray-100 border border-transparent hover:border-gray-200",
        item.premium && "opacity-60 cursor-not-allowed pointer-events-none"
      )}
    >
      <div
        className={cn(
          "p-2 rounded-lg transition-all duration-200",
          isActive
            ? "bg-white/20 shadow-md"
            : item.iconGradient
            ? `bg-gradient-to-br ${item.iconGradient} shadow-md`
            : "bg-primary/10 group-hover:bg-primary/20"
        )}
      >
        <div className={isActive ? "text-white" : "text-white"}>
          {item.icon}
        </div>
      </div>
      <div className="flex items-center space-x-2">
        <p
          className={cn(
            "font-medium text-sm",
            isActive ? "text-white" : "text-gray-700 group-hover:text-gray-900"
          )}
        >
          {item.label}
        </p>
        {item.premium && <CrownIcon className="h-3 w-3 text-yellow-500" />}
      </div>
      {item.badge && (
        <Badge
          variant="secondary"
          className={cn(
            "ml-auto text-xs",
            isActive
              ? "bg-white/20 text-white"
              : "bg-gradient-to-r from-gray-100 to-gray-200"
          )}
        >
          {item.badge}
        </Badge>
      )}
      {item.notification && (
        <div className="ml-auto w-2 h-2 bg-gradient-to-r from-red-500 to-pink-500 rounded-full animate-pulse"></div>
      )}
    </Link>
  );
};
