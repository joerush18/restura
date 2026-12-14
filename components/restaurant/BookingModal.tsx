"use client";

import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@restura/components/ui/dialog";
import { Button } from "@restura/components/ui/button";
import { Input } from "@restura/components/ui/input";
import { Label } from "@restura/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@restura/components/ui/select";
import { Textarea } from "@restura/components/ui/textarea";
import {
  Calendar,
  Clock,
  Users,
  MessageSquare,
  AlertCircle,
} from "lucide-react";
import { useToast } from "@restura/components/ui/use-toast";

interface BookingModalProps {
  business: any;
  selectedDate?: string;
  selectedTime?: string;
  onSuccess?: () => void;
  onClose?: () => void;
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  renderContentOnly?: boolean;
  /** Pared-back look for the public storefront: plain labels, one-line summary, no info box. */
  minimal?: boolean;
}

const BookingModal = ({
  business,
  selectedDate: preSelectedDate,
  selectedTime: preSelectedTime,
  onSuccess,
  onClose,
  isOpen: externalIsOpen,
  onOpenChange: externalOnOpenChange,
  renderContentOnly = false,
  minimal = false,
}: BookingModalProps) => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    date: preSelectedDate || "",
    numberOfGuests: "2",
    arrivalTime: "",
    estimatedStay: "2",
    specialRequests: "",
  });

  const [selectedTimeSlot, setSelectedTimeSlot] = useState(
    preSelectedTime || ""
  );
  const [isOpen, setIsOpen] = useState(false);

  // Handle external state management
  useEffect(() => {
    if (externalIsOpen !== undefined) {
      setIsOpen(externalIsOpen);
    }
  }, [externalIsOpen]);

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (externalOnOpenChange) {
      externalOnOpenChange(open);
    }
    if (!open && onClose) {
      onClose();
    }
  };

  const availableTimeSlots = [
    "11:00",
    "11:30",
    "12:00",
    "12:30",
    "13:00",
    "13:30",
    "14:00",
    "14:30",
    "15:00",
    "15:30",
    "16:00",
    "16:30",
    "17:00",
    "17:30",
    "18:00",
    "18:30",
    "19:00",
    "19:30",
    "20:00",
    "20:30",
    "21:00",
    "21:30",
    "22:00",
  ];


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const bookingData = {
        businessId: business.id,
        customerName: formData.name,
        customerEmail: formData.email,
        customerPhone: formData.phone,
        numberOfGuests: parseInt(formData.numberOfGuests),
        bookingDate: formData.date,
        startTime: selectedTimeSlot,
        endTime: calculateEndTime(
          selectedTimeSlot,
          parseInt(formData.estimatedStay)
        ),
        specialRequests: formData.specialRequests,
        // No tableId - will be allocated when they arrive
      };

      // Submitting booking

      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bookingData),
      });

      // Response received

      if (response.ok) {
        const result = await response.json();
        // Booking successful

        // Show success toast
        toast({
          title: "Booking Submitted Successfully!",
          description: `Your booking #${result.booking.bookingNumber} has been submitted. We'll confirm shortly!`,
          duration: 6000,
        });

        // Reset form
        setFormData({
          name: "",
          email: "",
          phone: "",
          date: preSelectedDate || "",
          numberOfGuests: "2",
          arrivalTime: "",
          estimatedStay: "2",
          specialRequests: "",
        });
        setSelectedTimeSlot(preSelectedTime || "");

        // Close modal
        setIsOpen(false);

        // Call success callback if provided
        if (onSuccess) {
          onSuccess();
        }
      } else {
        const errorData = await response.json();
        console.error("Booking failed:", errorData);
        throw new Error(errorData.error || "Failed to submit booking");
      }
    } catch (error) {
      console.error("Booking error:", error);
      toast({
        variant: "destructive",
        title: "Booking Failed",
        description: (error as Error).message,
        duration: 5000,
      });
    } finally {
      setLoading(false);
    }
  };

  const calculateEndTime = (startTime: string, stayHours: number) => {
    const [hours, minutes] = startTime.split(":").map(Number);
    const endTime = new Date(2000, 0, 1, hours + stayHours, minutes);
    return endTime.toTimeString().slice(0, 5);
  };

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const sectionTitle = (icon: React.ReactNode, text: string, minimalText: string) =>
    minimal ? (
      <h3 className="!font-sans !tracking-[0.25em] text-xs font-semibold uppercase tracking-[0.25em] text-muted-foreground">
        {minimalText}
      </h3>
    ) : (
      <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
        {icon}
        {text}
      </h3>
    );

  const renderBookingForm = () => (
    <form onSubmit={handleSubmit} className={minimal ? "space-y-10" : "space-y-6"}>
      {/* Customer Information */}
      <div className="space-y-4">
        {sectionTitle(<Users className="h-5 w-5 text-primary" />, "Customer Information", "You")}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="name">Full Name *</Label>
            <Input
              id="name"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Enter your full name"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email Address *</Label>
            <Input
              id="email"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="Enter your email"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="phone">Phone Number *</Label>
            <Input
              id="phone"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              placeholder="Enter your phone number"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="numberOfGuests">Number of Guests *</Label>
            <Select
              value={formData.numberOfGuests}
              onValueChange={(value) =>
                setFormData((prev) => ({ ...prev, numberOfGuests: value }))
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Select number of guests" />
              </SelectTrigger>
              <SelectContent>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                  <SelectItem key={num} value={num.toString()}>
                    {num} {num === 1 ? "Guest" : "Guests"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Booking Details */}
      <div className="space-y-4">
        {sectionTitle(<Calendar className="h-5 w-5 text-primary" />, "Booking Details", "When")}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label htmlFor="date">Date *</Label>
            <Input
              id="date"
              name="date"
              type="date"
              value={formData.date}
              onChange={handleChange}
              min={new Date().toISOString().split("T")[0]}
              max={
                new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
                  .toISOString()
                  .split("T")[0]
              }
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="arrivalTime">Arrival Time *</Label>
            <Select
              value={selectedTimeSlot}
              onValueChange={setSelectedTimeSlot}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select arrival time" />
              </SelectTrigger>
              <SelectContent>
                {availableTimeSlots.map((time) => (
                  <SelectItem key={time} value={time}>
                    {time}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="estimatedStay">Estimated Stay *</Label>
            <Select
              value={formData.estimatedStay}
              onValueChange={(value) =>
                setFormData((prev) => ({ ...prev, estimatedStay: value }))
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Select duration" />
              </SelectTrigger>
              <SelectContent>
                {[1, 1.5, 2, 2.5, 3, 3.5, 4].map((hours) => (
                  <SelectItem key={hours} value={hours.toString()}>
                    {hours} {hours === 1 ? "Hour" : "Hours"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Special Requests */}
      <div className="space-y-4">
        {sectionTitle(<MessageSquare className="h-5 w-5 text-primary" />, "Special Requests", "Anything else?")}

        <div className="space-y-2">
          <Label htmlFor="specialRequests">Special Requests (Optional)</Label>
          <Textarea
            id="specialRequests"
            name="specialRequests"
            value={formData.specialRequests}
            onChange={handleChange}
            placeholder="Any special requests? (e.g., window seat, outside seating, dietary restrictions)"
            rows={3}
          />
        </div>
      </div>

      {/* Booking Summary */}
      {minimal && selectedTimeSlot && formData.date && (
        <p className="border-t border-foreground/10 pt-6 text-sm text-muted-foreground" aria-live="polite">
          <span className="font-semibold text-foreground">
            {new Date(formData.date).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
          </span>
          , {selectedTimeSlot}–{calculateEndTime(selectedTimeSlot, parseInt(formData.estimatedStay))} · {formData.numberOfGuests}{" "}
          {parseInt(formData.numberOfGuests) === 1 ? "guest" : "guests"}
        </p>
      )}
      {!minimal && selectedTimeSlot && formData.date && (
        <div className="bg-primary/5 border border-primary/20 rounded-xl p-6 shadow-soft">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
              <Calendar className="h-4 w-4 text-primary-foreground" />
            </div>
            <h4 className="text-lg font-semibold text-foreground">
              Booking Summary
            </h4>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 bg-primary/10 rounded-full flex items-center justify-center">
                  <Calendar className="h-3 w-3 text-primary" />
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    Date
                  </p>
                  <p className="text-sm font-semibold text-foreground">
                    {new Date(formData.date).toLocaleDateString("en-US", {
                      weekday: "long",
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-6 h-6 bg-[hsl(var(--chart-3))]/10 rounded-full flex items-center justify-center">
                  <Clock className="h-3 w-3 text-[hsl(var(--chart-3))]" />
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    Arrival Time
                  </p>
                  <p className="text-sm font-semibold text-foreground">
                    {selectedTimeSlot}
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 bg-[hsl(var(--chart-2))]/10 rounded-full flex items-center justify-center">
                  <Users className="h-3 w-3 text-[hsl(var(--chart-2))]" />
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    Guests
                  </p>
                  <p className="text-sm font-semibold text-foreground">
                    {formData.numberOfGuests}{" "}
                    {parseInt(formData.numberOfGuests) === 1
                      ? "Guest"
                      : "Guests"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-6 h-6 bg-[hsl(var(--chart-4))]/10 rounded-full flex items-center justify-center">
                  <Clock className="h-3 w-3 text-[hsl(var(--chart-4))]" />
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    Duration
                  </p>
                  <p className="text-sm font-semibold text-foreground">
                    {formData.estimatedStay}{" "}
                    {parseFloat(formData.estimatedStay) === 1
                      ? "Hour"
                      : "Hours"}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-primary/20">
            <div className="flex items-center gap-3">
              <div className="w-6 h-6 bg-[hsl(var(--chart-5))]/10 rounded-full flex items-center justify-center">
                <Clock className="h-3 w-3 text-[hsl(var(--chart-5))]" />
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  Estimated End Time
                </p>
                <p className="text-sm font-semibold text-foreground">
                  {calculateEndTime(
                    selectedTimeSlot,
                    parseInt(formData.estimatedStay)
                  )}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Important Information */}
      {!minimal && (
      <div className="bg-[hsl(var(--chart-2))]/10 border border-[hsl(var(--chart-2))]/30 rounded-xl p-6 shadow-soft">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-8 h-8 bg-[hsl(var(--chart-2))] rounded-full flex items-center justify-center">
            <AlertCircle className="h-4 w-4 text-primary-foreground" />
          </div>
          <h4 className="text-lg font-semibold text-[hsl(var(--chart-2))]">
            Important Information
          </h4>
        </div>

        <div className="space-y-3">
          <div className="flex items-start gap-3">
            <div className="w-2 h-2 bg-[hsl(var(--chart-2))] rounded-full mt-2 flex-shrink-0"></div>
            <p className="text-sm text-foreground">
              <span className="font-medium">Confirmation:</span> Bookings are
              confirmed within 2 hours of submission
            </p>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-2 h-2 bg-[hsl(var(--chart-2))] rounded-full mt-2 flex-shrink-0"></div>
            <p className="text-sm text-foreground">
              <span className="font-medium">Table Allocation:</span> Table
              allocation is done when you arrive at the restaurant
            </p>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-2 h-2 bg-[hsl(var(--chart-2))] rounded-full mt-2 flex-shrink-0"></div>
            <p className="text-sm text-foreground">
              <span className="font-medium">Special Requests:</span> Special
              requests are accommodated based on availability
            </p>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-2 h-2 bg-[hsl(var(--chart-2))] rounded-full mt-2 flex-shrink-0"></div>
            <p className="text-sm text-foreground">
              <span className="font-medium">Arrival:</span> Please arrive 5
              minutes before your scheduled time
            </p>
          </div>
        </div>
      </div>
      )}

      {/* Submit Button */}
      <Button
        type="submit"
        disabled={loading}
        className={
          minimal
            ? "h-12 w-full rounded-full bg-foreground text-sm font-semibold text-background hover:bg-primary"
            : "w-full bg-primary hover:bg-primary/90 text-primary-foreground py-3 rounded-lg font-semibold"
        }
      >
        {loading ? "Submitting..." : "Submit Booking"}
      </Button>
    </form>
  );

  if (renderContentOnly) {
    return renderBookingForm();
  }

  return (
    <>
      <Button
        onClick={() => setIsOpen(true)}
        className="bg-primary hover:bg-primary/90 text-primary-foreground px-8 py-3 rounded-lg font-semibold text-lg shadow-soft hover:shadow-elevated transition-all duration-300"
      >
        Book Your Table
      </Button>

      <Dialog open={isOpen} onOpenChange={handleOpenChange}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-foreground flex items-center gap-2">
              <Calendar className="h-6 w-6 text-primary" />
              Make Your Reservation
            </DialogTitle>
          </DialogHeader>
          {renderBookingForm()}
        </DialogContent>
      </Dialog>
    </>
  );
};

export default BookingModal;
