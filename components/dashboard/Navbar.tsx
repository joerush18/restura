"use client";

import React, { useState, useEffect } from "react";
import {
  Bell,
  Eye,
  Search,
  Settings,
  HelpCircle,
  MessageSquare,
  Activity,
  User,
  Shield,
  Zap,
  CheckCircle,
  AlertTriangle,
  Clock,
  Package,
  X,
  Crown,
} from "lucide-react";
import { UserButton } from "@clerk/nextjs";
import { ThemeToggle } from "../theme-toggle";
import { Button } from "@restura/components/ui/button";
import SearchBox from "@restura/components/custom/SearchBox";
import { SidebarTrigger, useSidebar } from "../ui/sidebar";
import { cn } from "@restura/lib/utils";
import { useParams, useRouter } from "next/navigation";
import { Badge } from "@restura/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@restura/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@restura/components/ui/tooltip";
import { getOrdersByBusiness } from "@restura/actions/order/action";
import useBusiness from "@restura/hooks/useBusiness";
import {
  showOrderNotification,
  showBookingNotification,
} from "@restura/lib/utils/toast-utils";
import { playNotificationSound } from "@restura/lib/utils/notification-sound";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@restura/components/ui/dialog";

interface Notification {
  id: string;
  title: string;
  message: string;
  time: string;
  type: "order" | "booking" | "payment" | "system";
  read: boolean;
  orderId?: string;
  bookingId?: string;
}

const Navbar = () => {
  const state = useSidebar();
  const isExpanded = state.state === "expanded";
  const params = useParams();
  const router = useRouter();
  const restaurantId = params.restaurantId as string;
  const { businessId } = useBusiness();

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [lastOrderId, setLastOrderId] = useState<string | null>(null);
  const [lastBookingId, setLastBookingId] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showNotificationPopup, setShowNotificationPopup] = useState(false);
  const [latestNotification, setLatestNotification] =
    useState<Notification | null>(null);

  // Load sound settings from localStorage
  useEffect(() => {
    const savedSettings = localStorage.getItem("soundSettings");
    if (savedSettings) {
      try {
        const parsedSettings = JSON.parse(savedSettings);
        setSoundEnabled(parsedSettings.soundEnabled);
      } catch (error) {
        console.error("Error loading sound settings:", error);
      }
    }
  }, []);

  // Polling for new orders and notifications
  useEffect(() => {
    let interval: NodeJS.Timeout;

    const fetchOrders = async () => {
      if (!businessId) return;
      try {
        const fetchedOrders = await getOrdersByBusiness(businessId);

        // Check for new orders
        if (fetchedOrders.length > 0 && fetchedOrders[0].id !== lastOrderId) {
          if (lastOrderId) {
            // New order detected
            const newOrder = fetchedOrders[0];

            // Create notification
            const newNotification: Notification = {
              id: newOrder.id,
              title: `New Order #${newOrder.orderNumber}`,
              message: `Order from ${
                newOrder.customerName
              } - $${newOrder.total.toFixed(2)}`,
              time: new Date().toLocaleTimeString(),
              type: "order",
              read: false,
              orderId: newOrder.id,
            };

            setNotifications((prev) => [newNotification, ...prev]);
            setUnreadCount((prev) => prev + 1);
            setLatestNotification(newNotification);
            setShowNotificationPopup(true);

            // Play sound if enabled
            if (soundEnabled) {
              playNotificationSound();
            }

            // Show toast
            showOrderNotification(
              newOrder.orderNumber,
              newOrder.customerName,
              newOrder.total
            );
          }
          setLastOrderId(fetchedOrders[0].id);
        }
      } catch (error) {
        console.error("Error fetching orders:", error);
      }
    };

    const fetchBookings = async () => {
      if (!businessId) return;
      try {
        const response = await fetch(`/api/bookings?businessId=${businessId}`);
        const data = await response.json();
        const fetchedBookings = data.bookings || [];

        // Check for new bookings
        if (
          fetchedBookings.length > 0 &&
          fetchedBookings[0].id !== lastBookingId
        ) {
          if (lastBookingId) {
            // New booking detected
            const newBooking = fetchedBookings[0];

            // Create notification (for dropdown only)
            const newNotification: Notification = {
              id: `booking-${newBooking.id}`,
              title: `New Booking #${newBooking.bookingNumber}`,
              message: `Booking from ${newBooking.customerName} for ${newBooking.numberOfGuests} guests at ${newBooking.startTime}`,
              time: new Date().toLocaleTimeString(),
              type: "booking",
              read: false,
              bookingId: newBooking.id,
            };

            setNotifications((prev) => [newNotification, ...prev]);
            setUnreadCount((prev) => prev + 1);

            // Play sound if enabled
            if (soundEnabled) {
              playNotificationSound();
            }

            // Show toast notification only
            showBookingNotification(
              newBooking.startTime,
              newBooking.numberOfGuests
            );
          }
          setLastBookingId(fetchedBookings[0].id);
        }
      } catch (error) {
        console.error("Error fetching bookings:", error);
      }
    };

    fetchOrders();
    fetchBookings();
    interval = setInterval(() => {
      fetchOrders();
      fetchBookings();
    }, 5000);

    return () => clearInterval(interval);
  }, [businessId, lastOrderId, lastBookingId, soundEnabled]);

  const handlePreview = () => {
    if (restaurantId) {
      window.open(`/restaurant/${restaurantId}`, "_blank");
    }
  };

  const handleViewNotifications = () => {
    router.push(`/${restaurantId}/notifications`);
  };

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnreadCount(0);
  };

  const handleNotificationClick = (notification: Notification) => {
    // Mark as read
    setNotifications((prev) =>
      prev.map((n) => (n.id === notification.id ? { ...n, read: true } : n))
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));

    // Navigate to appropriate page based on notification type
    if (notification.type === "order" && notification.orderId) {
      router.push(`/${restaurantId}/orders`);
    } else if (notification.type === "booking" && notification.bookingId) {
      router.push(`/${restaurantId}/bookings`);
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "order":
        return <Package className="h-4 w-4 text-blue-500" />;
      case "booking":
        return <Clock className="h-4 w-4 text-green-500" />;
      case "payment":
        return <CheckCircle className="h-4 w-4 text-emerald-500" />;
      case "system":
        return <AlertTriangle className="h-4 w-4 text-orange-500" />;
      default:
        return <Bell className="h-4 w-4 text-gray-500" />;
    }
  };

  return (
    <TooltipProvider>
      <div
        className={cn(
          "flex h-16 items-center justify-between px-6 border-b border-gray-200 fixed top-0 right-0 z-40 bg-white/80 backdrop-blur-sm transition-all duration-200 ease-linear shadow-sm",
          isExpanded ? "left-64" : "left-0"
        )}
      >
        {/* Left Section */}
        <div className="flex items-center space-x-4">
          <Tooltip>
            <TooltipTrigger asChild>
              <SidebarTrigger />
            </TooltipTrigger>
            <TooltipContent>
              <p>Toggle Sidebar</p>
            </TooltipContent>
          </Tooltip>

          {/* Enhanced Search */}
          <div className="relative hidden md:block">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search anything..."
              className="w-80 pl-10 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-gray-50 hover:bg-white transition-colors duration-200"
            />
          </div>
        </div>

        {/* Right Section */}
        <div className="flex items-center space-x-3">
          {/* Preview Button */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                onClick={handlePreview}
                className="text-gray-700 hover:text-gray-900"
              >
                <Eye className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Preview Restaurant Website</p>
            </TooltipContent>
          </Tooltip>

          {/* Notifications */}
          <Tooltip>
            <TooltipTrigger asChild>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="relative">
                    <Bell className="h-4 w-4" />
                    {unreadCount > 0 && (
                      <Badge className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs bg-red-500 animate-pulse">
                        {unreadCount > 9 ? "9+" : unreadCount}
                      </Badge>
                    )}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-80">
                  <DropdownMenuLabel className="flex items-center justify-between">
                    <span>Notifications</span>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary" className="text-xs">
                        {unreadCount} unread
                      </Badge>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 px-2 text-xs"
                        onClick={handleMarkAllRead}
                      >
                        Mark all read
                      </Button>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {notifications.length === 0 ? (
                    <DropdownMenuItem
                      disabled
                      className="text-center text-gray-500"
                    >
                      No notifications
                    </DropdownMenuItem>
                  ) : (
                    notifications.slice(0, 5).map((notification) => (
                      <DropdownMenuItem
                        key={notification.id}
                        className="flex items-start space-x-3 p-3 cursor-pointer hover:bg-gray-50"
                        onClick={() => handleNotificationClick(notification)}
                      >
                        <div className="flex-shrink-0 mt-0.5">
                          {getNotificationIcon(notification.type)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <p className="text-sm font-medium text-gray-900">
                              {notification.title}
                            </p>
                            <span className="text-xs text-gray-500">
                              {notification.time}
                            </span>
                          </div>
                          <p className="text-sm text-gray-600 mt-1">
                            {notification.message}
                          </p>
                          {!notification.read && (
                            <div className="w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
                          )}
                        </div>
                      </DropdownMenuItem>
                    ))
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className="text-center text-blue-600 hover:text-blue-700"
                    onClick={handleViewNotifications}
                  >
                    View all notifications ({notifications.length})
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </TooltipTrigger>
            <TooltipContent>
              <p>Notifications ({unreadCount} unread)</p>
            </TooltipContent>
          </Tooltip>

          {/* Messages */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="relative opacity-60 cursor-not-allowed"
                disabled
              >
                <MessageSquare className="h-4 w-4" />
                <Badge className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs bg-green-500">
                  1
                </Badge>
                <Crown className="absolute -bottom-1 -right-1 h-3 w-3 text-yellow-500" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Messages (Premium Feature)</p>
            </TooltipContent>
          </Tooltip>

          {/* Activity */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="sm">
                <Activity className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Activity Log</p>
            </TooltipContent>
          </Tooltip>

          {/* Help */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="sm">
                <HelpCircle className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Help & Support</p>
            </TooltipContent>
          </Tooltip>

          {/* Settings */}
          <Tooltip>
            <TooltipTrigger asChild>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm">
                    <Settings className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>Notification Settings</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => {
                      setSoundEnabled(!soundEnabled);
                      localStorage.setItem(
                        "soundSettings",
                        JSON.stringify({ soundEnabled: !soundEnabled })
                      );
                    }}
                    className="flex items-center justify-between"
                  >
                    <span>Sound Notifications</span>
                    <div
                      className={`w-4 h-4 rounded border ${
                        soundEnabled
                          ? "bg-green-500 border-green-500"
                          : "bg-gray-200 border-gray-300"
                      }`}
                    >
                      {soundEnabled && (
                        <CheckCircle className="w-4 h-4 text-white" />
                      )}
                    </div>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={handleMarkAllRead}
                    className="text-blue-600"
                  >
                    Mark all notifications as read
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => {
                      setNotifications([]);
                      setUnreadCount(0);
                    }}
                    className="text-red-600"
                  >
                    Clear all notifications
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </TooltipTrigger>
            <TooltipContent>
              <p>Settings</p>
            </TooltipContent>
          </Tooltip>

          {/* Theme Toggle */}
          <Tooltip>
            <TooltipTrigger asChild>
              <ThemeToggle />
            </TooltipTrigger>
            <TooltipContent>
              <p>Toggle Theme</p>
            </TooltipContent>
          </Tooltip>

          {/* User Profile */}
          <div className="flex items-center space-x-3 pl-3 border-l border-gray-200">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-medium text-gray-900">Admin User</p>
              <p className="text-xs text-gray-500">admin@restaurant.com</p>
            </div>
            <Tooltip>
              <TooltipTrigger asChild>
                <UserButton
                  afterSignOutUrl="/"
                  appearance={{
                    elements: {
                      avatarBox: "h-8 w-8",
                    },
                  }}
                />
              </TooltipTrigger>
              <TooltipContent>
                <p>User Profile</p>
              </TooltipContent>
            </Tooltip>
          </div>
        </div>
      </div>

      {/* Notification Popup */}
      <Dialog
        open={showNotificationPopup}
        onOpenChange={setShowNotificationPopup}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {latestNotification &&
                getNotificationIcon(latestNotification.type)}
              New Notification
            </DialogTitle>
          </DialogHeader>
          {latestNotification && (
            <div className="space-y-4">
              <div className="flex items-start space-x-3">
                <div className="flex-shrink-0 mt-1">
                  {getNotificationIcon(latestNotification.type)}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-lg font-semibold text-gray-900">
                    {latestNotification.title}
                  </h3>
                  <p className="text-sm text-gray-600 mt-1">
                    {latestNotification.message}
                  </p>
                  <p className="text-xs text-gray-500 mt-2">
                    {latestNotification.time}
                  </p>
                </div>
              </div>
              <div className="flex gap-2 pt-4">
                <Button
                  onClick={() => {
                    handleNotificationClick(latestNotification);
                    setShowNotificationPopup(false);
                  }}
                  className="flex-1"
                >
                  View Details
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setShowNotificationPopup(false)}
                  className="flex-1"
                >
                  Dismiss
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </TooltipProvider>
  );
};

export default Navbar;
