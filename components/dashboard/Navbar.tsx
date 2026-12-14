"use client";

import React, { useState, useEffect } from "react";
import {
  Bell,
  Eye,
  Search,
  Settings,
  CheckCircle,
  AlertTriangle,
  Clock,
  Package,
} from "lucide-react";
import { UserButton, useUser } from "@clerk/nextjs";
import { ThemeToggle } from "@restura/components/theme-toggle";
import { Button } from "@restura/components/ui/button";
import { Input } from "@restura/components/ui/input";
import { SidebarTrigger, useSidebar } from "@restura/components/ui/sidebar";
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
import { getOrdersByBusiness } from "@restura/services/order.service";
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
import { POLL_INTERVAL_MS } from "@restura/lib/configs/polling";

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
  const { user } = useUser();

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
    const interval: NodeJS.Timeout = setInterval(() => {
      fetchOrders();
      fetchBookings();
    }, POLL_INTERVAL_MS);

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
        return <Package className="h-4 w-4 text-[hsl(var(--chart-3))]" />;
      case "booking":
        return <Clock className="h-4 w-4 text-primary" />;
      case "payment":
        return <CheckCircle className="h-4 w-4 text-primary" />;
      case "system":
        return <AlertTriangle className="h-4 w-4 text-[hsl(var(--chart-2))]" />;
      default:
        return <Bell className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const iconButton =
    "relative h-10 w-10 rounded-full text-muted-foreground hover:bg-muted hover:text-foreground";

  return (
    <TooltipProvider delayDuration={300}>
      <header
        className={cn(
          "fixed right-0 top-0 z-40 flex h-16 items-center justify-between gap-4 border-b border-border/70 bg-card/85 px-4 backdrop-blur-md transition-[left] duration-200 ease-linear md:px-6",
          isExpanded ? "md:left-64" : "left-0",
        )}
      >
        {/* Left: sidebar toggle + search */}
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <SidebarTrigger
            className="h-10 w-10 rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label="Toggle sidebar"
          />
          <div className="relative hidden w-full max-w-sm md:block">
            <Search
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              type="search"
              aria-label="Search"
              placeholder="Search orders, menus, bookings..."
              className="h-10 rounded-full border-transparent bg-muted pl-10 pr-14 shadow-none focus-visible:bg-card"
            />
            <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-md border border-border bg-card px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground lg:block">
              ⌘K
            </kbd>
          </div>
        </div>

        {/* Right: actions */}
        <div className="flex items-center gap-1.5">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={handlePreview}
                className={iconButton}
                aria-label="Preview restaurant website"
              >
                <Eye className="h-[18px] w-[18px]" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Preview restaurant website</TooltipContent>
          </Tooltip>

          {/* Notifications */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className={iconButton}
                aria-label={`Notifications, ${unreadCount} unread`}
              >
                <Bell className="h-[18px] w-[18px]" />
                {unreadCount > 0 && (
                  <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold leading-none text-destructive-foreground ring-2 ring-card">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="w-96 overflow-hidden rounded-xl p-0 shadow-elevated"
            >
              <DropdownMenuLabel className="flex items-center justify-between px-4 py-3">
                <span className="text-sm font-semibold">Notifications</span>
                <div className="flex items-center gap-2">
                  <Badge variant="success">{unreadCount} unread</Badge>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-xs"
                    onClick={handleMarkAllRead}
                  >
                    Mark all read
                  </Button>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator className="m-0" />
              <div className="max-h-96 overflow-y-auto p-1">
                {notifications.length === 0 ? (
                  <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
                      <Bell
                        className="h-5 w-5 text-muted-foreground"
                        aria-hidden
                      />
                    </span>
                    <p className="text-sm font-medium">You&apos;re all caught up</p>
                    <p className="text-xs text-muted-foreground">
                      New orders and bookings will show up here.
                    </p>
                  </div>
                ) : (
                  notifications.slice(0, 5).map((notification) => (
                    <DropdownMenuItem
                      key={notification.id}
                      className="flex cursor-pointer items-start gap-3 rounded-lg p-3"
                      onClick={() => handleNotificationClick(notification)}
                    >
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted">
                        {getNotificationIcon(notification.type)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-sm font-semibold text-foreground">
                            {notification.title}
                          </p>
                          <span className="shrink-0 text-xs text-muted-foreground">
                            {notification.time}
                          </span>
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">
                          {notification.message}
                        </p>
                      </div>
                      {!notification.read && (
                        <span
                          className="mt-2 h-2 w-2 shrink-0 rounded-full bg-primary"
                          aria-label="Unread"
                        />
                      )}
                    </DropdownMenuItem>
                  ))
                )}
              </div>
              <DropdownMenuSeparator className="m-0" />
              <DropdownMenuItem
                className="cursor-pointer justify-center rounded-none py-3 text-sm font-semibold text-primary focus:text-primary"
                onClick={handleViewNotifications}
              >
                View all notifications
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Notification settings */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className={iconButton}
                aria-label="Notification settings"
              >
                <Settings className="h-[18px] w-[18px]" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60 rounded-xl">
              <DropdownMenuLabel>Notification settings</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => {
                  setSoundEnabled(!soundEnabled);
                  localStorage.setItem(
                    "soundSettings",
                    JSON.stringify({ soundEnabled: !soundEnabled }),
                  );
                }}
                className="flex cursor-pointer items-center justify-between"
              >
                <span>Sound notifications</span>
                <span
                  className={cn(
                    "flex h-4 w-4 items-center justify-center rounded border",
                    soundEnabled
                      ? "border-primary bg-primary"
                      : "border-border bg-muted",
                  )}
                >
                  {soundEnabled && (
                    <CheckCircle className="h-4 w-4 text-primary-foreground" />
                  )}
                </span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={handleMarkAllRead}
                className="cursor-pointer"
              >
                Mark all as read
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  setNotifications([]);
                  setUnreadCount(0);
                }}
                className="cursor-pointer text-destructive focus:text-destructive"
              >
                Clear all notifications
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <ThemeToggle />

          {/* User */}
          <div className="ml-1.5 flex items-center gap-3 border-l border-border pl-3">
            <UserButton
              afterSignOutUrl="/"
              appearance={{ elements: { avatarBox: "h-9 w-9" } }}
            />
            <div className="hidden min-w-0 text-left lg:block">
              <p className="max-w-[160px] truncate text-sm font-semibold text-foreground">
                {user?.fullName || user?.firstName || "Owner"}
              </p>
              <p className="max-w-[160px] truncate text-xs text-muted-foreground">
                {user?.primaryEmailAddress?.emailAddress}
              </p>
            </div>
          </div>
        </div>
      </header>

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
                  <h3 className="text-lg font-semibold text-foreground">
                    {latestNotification.title}
                  </h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    {latestNotification.message}
                  </p>
                  <p className="text-xs text-muted-foreground mt-2">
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
