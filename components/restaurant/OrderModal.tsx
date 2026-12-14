"use client";

import React, { useState } from "react";
import { Button } from "@restura/components/ui/button";
import { Input } from "@restura/components/ui/input";
import { Label } from "@restura/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@restura/components/ui/dialog";
import { ShoppingCart, Plus, Minus, CheckCircle } from "lucide-react";
import { useToast } from "@restura/components/ui/use-toast";

interface OrderModalProps {
  business: any;
  cart: Array<{ id: string; name: string; price: number; quantity: number }>;
  onUpdateCart: (
    cart: Array<{ id: string; name: string; price: number; quantity: number }>
  ) => void;
}

const OrderModal = ({ business, cart, onUpdateCart }: OrderModalProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    orderType: "DINE_IN" as "DINE_IN" | "TAKEAWAY" | "DELIVERY",
    address: "",
    deliveryInstructions: "",
  });

  const { toast } = useToast();

  const getSubtotal = () => {
    return cart.reduce((total, item) => total + item.price * item.quantity, 0);
  };

  const getDeliveryCharge = () => {
    return formData.orderType === "DELIVERY" ? 10 : 0;
  };

  const getTotal = () => {
    return getSubtotal() + getDeliveryCharge();
  };

  const updateQuantity = (itemId: string, newQuantity: number) => {
    if (newQuantity <= 0) {
      onUpdateCart(cart.filter((item) => item.id !== itemId));
      return;
    }

    onUpdateCart(
      cart.map((item) =>
        item.id === itemId ? { ...item, quantity: newQuantity } : item
      )
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // Prepare order data
      const orderData = {
        businessId: business.id,
        orderType: formData.orderType,
        customerName: formData.name,
        customerEmail: formData.email,
        customerPhone: formData.phone,
        deliveryAddress: formData.address,
        deliveryInstructions: formData.deliveryInstructions,
        items: cart.map((item) => ({
          menuId: item.id,
          quantity: item.quantity,
          price: item.price,
        })),
      };

      // Create order via API
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(orderData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to create order");
      }

      const result = await response.json();

      // Show success message
      setIsSuccess(true);
      toast({
        title: "Order Placed Successfully!",
        description: `Your order #${result.order.orderNumber} has been placed. We'll contact you soon!`,
      });

      // Reset form and cart
      setTimeout(() => {
        setFormData({
          name: "",
          email: "",
          phone: "",
          orderType: "DINE_IN",
          address: "",
          deliveryInstructions: "",
        });
        onUpdateCart([]);
        setIsOpen(false);
        setIsSuccess(false);
        setIsSubmitting(false);
      }, 2000);
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Order Failed",
        description: (error as Error).message,
      });
      setIsSubmitting(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button className="w-full">
          <ShoppingCart className="h-4 w-4 mr-2" />
          Order Now
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Place Your Order</DialogTitle>
        </DialogHeader>

        {isSuccess ? (
          <div className="text-center py-8">
            <CheckCircle className="h-16 w-16 text-success mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-foreground mb-2">
              Order Placed Successfully!
            </h3>
            <p className="text-muted-foreground">
              Thank you for your order. We&apos;ll contact you soon with
              updates.
            </p>
          </div>
        ) : cart.length === 0 ? (
          <div className="text-center py-8">
            <ShoppingCart className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">Your cart is empty</p>
            <p className="text-sm text-muted-foreground">
              Add items from the menu to place an order
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Cart Items */}
            <div>
              <h3 className="font-semibold mb-3">Your Order</h3>
              <div className="space-y-3 max-h-48 overflow-y-auto">
                {cart.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-3 bg-muted rounded-lg"
                  >
                    <div className="flex-1">
                      <p className="font-medium">{item.name}</p>
                      <p className="text-sm text-muted-foreground">${item.price}</p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          updateQuantity(item.id, item.quantity - 1)
                        }
                        disabled={isSubmitting}
                      >
                        <Minus className="h-3 w-3" />
                      </Button>
                      <span className="w-8 text-center">{item.quantity}</span>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          updateQuantity(item.id, item.quantity + 1)
                        }
                        disabled={isSubmitting}
                      >
                        <Plus className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
              <div className="border-t pt-3 mt-3 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Subtotal:</span>
                  <span className="font-medium">
                    ${getSubtotal().toFixed(2)}
                  </span>
                </div>
                {formData.orderType === "DELIVERY" && (
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Delivery Charge:</span>
                    <span className="font-medium text-primary">
                      ${getDeliveryCharge().toFixed(2)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between items-center border-t pt-2">
                  <span className="font-semibold">Total:</span>
                  <span className="font-bold text-lg">
                    ${getTotal().toFixed(2)}
                  </span>
                </div>
              </div>
            </div>

            {/* Order Type Selection */}
            <div>
              <Label>Order Type</Label>
              <div className="grid grid-cols-3 gap-2 mt-2">
                <button
                  type="button"
                  onClick={() =>
                    setFormData({ ...formData, orderType: "DINE_IN" })
                  }
                  className={`p-3 rounded-lg border-2 transition-all ${
                    formData.orderType === "DINE_IN"
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border hover:border-input"
                  }`}
                  disabled={isSubmitting}
                >
                  <div className="text-center">
                    <div className="font-medium">Dine In</div>
                    <div className="text-xs text-muted-foreground">
                      Eat at restaurant
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setFormData({ ...formData, orderType: "TAKEAWAY" })
                  }
                  className={`p-3 rounded-lg border-2 transition-all ${
                    formData.orderType === "TAKEAWAY"
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border hover:border-input"
                  }`}
                  disabled={isSubmitting}
                >
                  <div className="text-center">
                    <div className="font-medium">Takeaway</div>
                    <div className="text-xs text-muted-foreground">Pick up order</div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setFormData({ ...formData, orderType: "DELIVERY" })
                  }
                  className={`p-3 rounded-lg border-2 transition-all ${
                    formData.orderType === "DELIVERY"
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border hover:border-input"
                  }`}
                  disabled={isSubmitting}
                >
                  <div className="text-center">
                    <div className="font-medium">Delivery</div>
                    <div className="text-xs text-muted-foreground">Home delivery</div>
                  </div>
                </button>
              </div>
            </div>

            {/* Customer Information */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  disabled={isSubmitting}
                  placeholder="Your name"
                />
              </div>
              <div>
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  name="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={handleChange}
                  required
                  disabled={isSubmitting}
                  placeholder="Your phone"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                required
                disabled={isSubmitting}
                placeholder="your@email.com"
              />
            </div>

            {formData.orderType === "DELIVERY" && (
              <div>
                <Label htmlFor="address">Delivery Address</Label>
                <Input
                  id="address"
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  required
                  disabled={isSubmitting}
                  placeholder="Your delivery address"
                />
              </div>
            )}

            {(formData.orderType === "DELIVERY" ||
              formData.orderType === "TAKEAWAY") && (
              <div>
                <Label htmlFor="deliveryInstructions">
                  {formData.orderType === "DELIVERY" ? "Delivery" : "Pickup"}{" "}
                  Instructions (Optional)
                </Label>
                <textarea
                  id="deliveryInstructions"
                  name="deliveryInstructions"
                  value={formData.deliveryInstructions}
                  onChange={handleChange}
                  rows={3}
                  disabled={isSubmitting}
                  className="w-full rounded-lg border border-input bg-card px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/15"
                  placeholder={`Any special ${
                    formData.orderType === "DELIVERY" ? "delivery" : "pickup"
                  } instructions...`}
                />
              </div>
            )}

            <div className="flex space-x-2 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsOpen(false)}
                className="flex-1"
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" className="flex-1" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Placing Order...
                  </>
                ) : (
                  <>
                    <ShoppingCart className="h-4 w-4 mr-2" />
                    Place Order
                  </>
                )}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default OrderModal;
