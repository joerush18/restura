// Enhanced toast utilities for better notifications
import { toast } from "@restura/components/ui/use-toast";

export interface ToastOptions {
  title: string;
  description?: string;
  type?:
    | "success"
    | "error"
    | "warning"
    | "info"
    | "order"
    | "booking"
    | "payment"
    | "system";
  duration?: number;
}

export const showToast = (options: ToastOptions) => {
  const { title, description, type = "info", duration = 5000 } = options;

  const getVariant = () => {
    switch (type) {
      case "success":
        return "default";
      case "error":
        return "destructive";
      case "warning":
        return "default";
      case "info":
        return "default";
      default:
        return "default";
    }
  };

  const getClassName = () => {
    switch (type) {
      case "success":
        return "border-green-200 bg-green-50 text-green-800";
      case "error":
        return "border-red-200 bg-red-50 text-red-800";
      case "warning":
        return "border-yellow-200 bg-yellow-50 text-yellow-800";
      case "info":
        return "border-blue-200 bg-blue-50 text-blue-800";
      case "order":
        return "border-blue-200 bg-blue-50 text-blue-800";
      case "booking":
        return "border-green-200 bg-green-50 text-green-800";
      case "payment":
        return "border-emerald-200 bg-emerald-50 text-emerald-800";
      case "system":
        return "border-orange-200 bg-orange-50 text-orange-800";
      default:
        return "border-gray-200 bg-gray-50 text-gray-800";
    }
  };

  return toast({
    title,
    description,
    variant: getVariant(),
    duration,
    className: `border ${getClassName()}`,
  });
};

// Specific toast functions for common use cases
export const showOrderNotification = (
  orderNumber: string,
  customerName: string,
  total: number
) => {
  return showToast({
    title: `New Order #${orderNumber}`,
    description: `Order from ${customerName} - $${total.toFixed(2)}`,
    type: "order",
    duration: 6000,
  });
};

export const showBookingNotification = (time: string, guests: number) => {
  return showToast({
    title: "New Booking",
    description: `Reservation for ${guests} guests at ${time}`,
    type: "booking",
    duration: 5000,
  });
};

export const showPaymentNotification = (
  orderNumber: string,
  amount: number
) => {
  return showToast({
    title: "Payment Received",
    description: `Payment of $${amount.toFixed(2)} for Order #${orderNumber}`,
    type: "payment",
    duration: 4000,
  });
};

export const showSystemNotification = (title: string, description: string) => {
  return showToast({
    title,
    description,
    type: "system",
    duration: 4000,
  });
};

export const showSuccessToast = (title: string, description?: string) => {
  return showToast({
    title,
    description,
    type: "success",
    duration: 3000,
  });
};

export const showErrorToast = (title: string, description?: string) => {
  return showToast({
    title,
    description,
    type: "error",
    duration: 5000,
  });
};

export const showWarningToast = (title: string, description?: string) => {
  return showToast({
    title,
    description,
    type: "warning",
    duration: 4000,
  });
};

export const showInfoToast = (title: string, description?: string) => {
  return showToast({
    title,
    description,
    type: "info",
    duration: 4000,
  });
};
