"use client";

import React, { useState, useEffect } from "react";
import Heading from "@restura/components/custom/Heading";
import { Card } from "@restura/components/ui/card";
import { Button } from "@restura/components/ui/button";
import { Input } from "@restura/components/ui/input";
import { Badge } from "@restura/components/ui/badge";
import {
  Bell,
  Package,
  Clock,
  CheckCircle,
  AlertTriangle,
  Search,
  Filter,
  Trash2,
  Check,
  Eye,
  EyeOff,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@restura/components/ui/select";
import { getOrdersByBusiness } from "@restura/actions/order/action";
import useBusiness from "@restura/hooks/useBusiness";
import { useToast } from "@restura/components/ui/use-toast";
import { logError } from "@restura/lib/utils/error-handler";
import { useRouter } from "next/navigation";

interface Notification {
  id: string;
  title: string;
  message: string;
  time: string;
  type: "order" | "booking" | "payment" | "system";
  read: boolean;
  orderId?: string;
}

const NotificationsPage = () => {
  const { businessId } = useBusiness();
  const { toast } = useToast();
  const router = useRouter();

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [filteredNotifications, setFilteredNotifications] = useState<
    Notification[]
  >([]);
  const [searchValue, setSearchValue] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [readFilter, setReadFilter] = useState<string>("all");
  const [lastOrderId, setLastOrderId] = useState<string | null>(null);

  // Polling for new orders and creating notifications
  useEffect(() => {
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
          }
          setLastOrderId(fetchedOrders[0].id);
        }
      } catch (error) {
        logError(error, "Error fetching orders");
      }
    };

    const interval: NodeJS.Timeout = setInterval(fetchOrders, 5000);
    fetchOrders();
    return () => clearInterval(interval);
  }, [businessId, lastOrderId]);

  // Filter notifications based on search and filters
  useEffect(() => {
    let filtered = [...notifications];

    // Search filter
    if (searchValue) {
      filtered = filtered.filter(
        (notification) =>
          notification.title
            .toLowerCase()
            .includes(searchValue.toLowerCase()) ||
          notification.message.toLowerCase().includes(searchValue.toLowerCase())
      );
    }

    // Type filter
    if (typeFilter !== "all") {
      filtered = filtered.filter(
        (notification) => notification.type === typeFilter
      );
    }

    // Read filter
    if (readFilter === "unread") {
      filtered = filtered.filter((notification) => !notification.read);
    } else if (readFilter === "read") {
      filtered = filtered.filter((notification) => notification.read);
    }

    setFilteredNotifications(filtered);
  }, [notifications, searchValue, typeFilter, readFilter]);

  const handleMarkAsRead = (notificationId: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === notificationId ? { ...n, read: true } : n))
    );
    toast({
      title: "Notification marked as read",
      description: "The notification has been marked as read",
    });
  };

  const handleMarkAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    toast({
      title: "All notifications marked as read",
      description: "All notifications have been marked as read",
    });
  };

  const handleDeleteNotification = (notificationId: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== notificationId));
    toast({
      title: "Notification deleted",
      description: "The notification has been deleted",
    });
  };

  const handleNotificationClick = (notification: Notification) => {
    // Mark as read if unread
    if (!notification.read) {
      handleMarkAsRead(notification.id);
    }

    // Navigate to orders page if it's an order notification
    if (notification.type === "order" && notification.orderId) {
      router.push(`/orders`);
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "order":
        return <Package className="h-5 w-5 text-blue-500" />;
      case "booking":
        return <Clock className="h-5 w-5 text-green-500" />;
      case "payment":
        return <CheckCircle className="h-5 w-5 text-emerald-500" />;
      case "system":
        return <AlertTriangle className="h-5 w-5 text-orange-500" />;
      default:
        return <Bell className="h-5 w-5 text-gray-500" />;
    }
  };

  const getTypeBadge = (type: string) => {
    switch (type) {
      case "order":
        return "bg-blue-100 text-blue-700 border-blue-200";
      case "booking":
        return "bg-green-100 text-green-700 border-green-200";
      case "payment":
        return "bg-emerald-100 text-emerald-700 border-emerald-200";
      case "system":
        return "bg-orange-100 text-orange-700 border-orange-200";
      default:
        return "bg-gray-100 text-gray-700 border-gray-200";
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Heading
          title="Notifications"
          subtitle={`Manage your notifications (${unreadCount} unread)`}
        />
        <div className="flex items-center space-x-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleMarkAllAsRead}
            disabled={unreadCount === 0}
          >
            <Check className="h-4 w-4 mr-2" />
            Mark all as read
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card className="p-6">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search notifications..."
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-[180px]">
              <Filter className="mr-2 h-4 w-4" />
              <SelectValue placeholder="Filter by type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="order">Orders</SelectItem>
              <SelectItem value="booking">Bookings</SelectItem>
              <SelectItem value="payment">Payments</SelectItem>
              <SelectItem value="system">System</SelectItem>
            </SelectContent>
          </Select>
          <Select value={readFilter} onValueChange={setReadFilter}>
            <SelectTrigger className="w-[180px]">
              <Eye className="mr-2 h-4 w-4" />
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="unread">Unread</SelectItem>
              <SelectItem value="read">Read</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </Card>

      {/* Notifications List */}
      <Card className="p-6">
        {filteredNotifications.length === 0 ? (
          <div className="text-center py-12">
            <Bell className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No notifications
            </h3>
            <p className="text-gray-500">
              {notifications.length === 0
                ? "You don't have any notifications yet."
                : "No notifications match your current filters."}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredNotifications.map((notification) => (
              <div
                key={notification.id}
                className={`p-4 border rounded-lg transition-all duration-200 hover:shadow-md cursor-pointer ${
                  notification.read
                    ? "bg-gray-50 border-gray-200"
                    : "bg-white border-blue-200 shadow-sm"
                }`}
                onClick={() => handleNotificationClick(notification)}
              >
                <div className="flex items-start space-x-4">
                  <div className="flex-shrink-0 mt-1">
                    {getNotificationIcon(notification.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center space-x-2">
                        <h4 className="text-sm font-medium text-gray-900">
                          {notification.title}
                        </h4>
                        <Badge className={getTypeBadge(notification.type)}>
                          {notification.type}
                        </Badge>
                        {!notification.read && (
                          <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                        )}
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="text-xs text-gray-500">
                          {notification.time}
                        </span>
                        <div className="flex items-center space-x-1">
                          {!notification.read && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleMarkAsRead(notification.id);
                              }}
                              className="h-6 w-6 p-0"
                            >
                              <Check className="h-3 w-3" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteNotification(notification.id);
                            }}
                            className="h-6 w-6 p-0 text-red-500 hover:text-red-700"
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    </div>
                    <p className="text-sm text-gray-600">
                      {notification.message}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="flex items-center space-x-3">
            <Bell className="h-8 w-8 text-blue-500" />
            <div>
              <p className="text-sm font-medium text-gray-600">Total</p>
              <p className="text-2xl font-bold text-gray-900">
                {notifications.length}
              </p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center space-x-3">
            <Eye className="h-8 w-8 text-green-500" />
            <div>
              <p className="text-sm font-medium text-gray-600">Unread</p>
              <p className="text-2xl font-bold text-gray-900">{unreadCount}</p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center space-x-3">
            <Package className="h-8 w-8 text-blue-500" />
            <div>
              <p className="text-sm font-medium text-gray-600">Orders</p>
              <p className="text-2xl font-bold text-gray-900">
                {notifications.filter((n) => n.type === "order").length}
              </p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center space-x-3">
            <Clock className="h-8 w-8 text-green-500" />
            <div>
              <p className="text-sm font-medium text-gray-600">Bookings</p>
              <p className="text-2xl font-bold text-gray-900">
                {notifications.filter((n) => n.type === "booking").length}
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default NotificationsPage;
