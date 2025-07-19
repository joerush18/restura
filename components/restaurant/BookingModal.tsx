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
  Mail,
  Phone,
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

  const generateTimeSlots = () => {
    const slots = [];
    for (let hour = 11; hour <= 22; hour++) {
      slots.push(`${hour.toString().padStart(2, "0")}:00`);
      if (hour < 22) {
        slots.push(`${hour.toString().padStart(2, "0")}:30`);
      }
    }
    return slots;
  };

  const isDateAvailable = (date: string) => {
    const selectedDate = new Date(date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return selectedDate >= today;
  };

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

      console.log("Submitting booking:", bookingData);

      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bookingData),
      });

      console.log("Response status:", response.status);

      if (response.ok) {
        const result = await response.json();
        console.log("Booking result:", result);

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

  const renderBookingForm = () => (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Customer Information */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
          <Users className="h-5 w-5 text-purple-600" />
          Customer Information
        </h3>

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
              className="rounded-lg"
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
              className="rounded-lg"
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
              className="rounded-lg"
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
              <SelectTrigger className="rounded-lg">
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
        <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
          <Calendar className="h-5 w-5 text-purple-600" />
          Booking Details
        </h3>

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
              className="rounded-lg"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="arrivalTime">Arrival Time *</Label>
            <Select
              value={selectedTimeSlot}
              onValueChange={setSelectedTimeSlot}
            >
              <SelectTrigger className="rounded-lg">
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
              <SelectTrigger className="rounded-lg">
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
        <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
          <MessageSquare className="h-5 w-5 text-purple-600" />
          Special Requests
        </h3>

        <div className="space-y-2">
          <Label htmlFor="specialRequests">Special Requests (Optional)</Label>
          <Textarea
            id="specialRequests"
            name="specialRequests"
            value={formData.specialRequests}
            onChange={handleChange}
            placeholder="Any special requests? (e.g., window seat, outside seating, dietary restrictions)"
            rows={3}
            className="rounded-lg"
          />
        </div>
      </div>

      {/* Booking Summary */}
      {selectedTimeSlot && formData.date && (
        <div className="bg-gradient-to-r from-blue-50 via-indigo-50 to-purple-50 border border-blue-200 rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center">
              <Calendar className="h-4 w-4 text-white" />
            </div>
            <h4 className="text-lg font-semibold text-gray-900">
              Booking Summary
            </h4>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center">
                  <Calendar className="h-3 w-3 text-blue-600" />
                </div>
                <div>
                  <p className="text-xs font-medium text-gray-500">Date</p>
                  <p className="text-sm font-semibold text-gray-900">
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
                <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center">
                  <Clock className="h-3 w-3 text-green-600" />
                </div>
                <div>
                  <p className="text-xs font-medium text-gray-500">
                    Arrival Time
                  </p>
                  <p className="text-sm font-semibold text-gray-900">
                    {selectedTimeSlot}
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 bg-purple-100 rounded-full flex items-center justify-center">
                  <Users className="h-3 w-3 text-purple-600" />
                </div>
                <div>
                  <p className="text-xs font-medium text-gray-500">Guests</p>
                  <p className="text-sm font-semibold text-gray-900">
                    {formData.numberOfGuests}{" "}
                    {parseInt(formData.numberOfGuests) === 1
                      ? "Guest"
                      : "Guests"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-6 h-6 bg-orange-100 rounded-full flex items-center justify-center">
                  <Clock className="h-3 w-3 text-orange-600" />
                </div>
                <div>
                  <p className="text-xs font-medium text-gray-500">Duration</p>
                  <p className="text-sm font-semibold text-gray-900">
                    {formData.estimatedStay}{" "}
                    {parseFloat(formData.estimatedStay) === 1
                      ? "Hour"
                      : "Hours"}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-blue-200">
            <div className="flex items-center gap-3">
              <div className="w-6 h-6 bg-indigo-100 rounded-full flex items-center justify-center">
                <Clock className="h-3 w-3 text-indigo-600" />
              </div>
              <div>
                <p className="text-xs font-medium text-gray-500">
                  Estimated End Time
                </p>
                <p className="text-sm font-semibold text-gray-900">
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
      <div className="bg-gradient-to-r from-amber-50 via-orange-50 to-yellow-50 border border-amber-200 rounded-xl p-6 shadow-sm">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-8 h-8 bg-gradient-to-r from-amber-500 to-orange-500 rounded-full flex items-center justify-center">
            <AlertCircle className="h-4 w-4 text-white" />
          </div>
          <h4 className="text-lg font-semibold text-amber-800">
            Important Information
          </h4>
        </div>

        <div className="space-y-3">
          <div className="flex items-start gap-3">
            <div className="w-2 h-2 bg-amber-500 rounded-full mt-2 flex-shrink-0"></div>
            <p className="text-sm text-amber-700">
              <span className="font-medium">Confirmation:</span> Bookings are
              confirmed within 2 hours of submission
            </p>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-2 h-2 bg-amber-500 rounded-full mt-2 flex-shrink-0"></div>
            <p className="text-sm text-amber-700">
              <span className="font-medium">Table Allocation:</span> Table
              allocation is done when you arrive at the restaurant
            </p>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-2 h-2 bg-amber-500 rounded-full mt-2 flex-shrink-0"></div>
            <p className="text-sm text-amber-700">
              <span className="font-medium">Special Requests:</span> Special
              requests are accommodated based on availability
            </p>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-2 h-2 bg-amber-500 rounded-full mt-2 flex-shrink-0"></div>
            <p className="text-sm text-amber-700">
              <span className="font-medium">Arrival:</span> Please arrive 5
              minutes before your scheduled time
            </p>
          </div>
        </div>
      </div>

      {/* Submit Button */}
      <Button
        type="submit"
        disabled={loading}
        className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white py-3 rounded-lg font-semibold"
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
        className="bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white px-8 py-3 rounded-lg font-semibold text-lg shadow-lg hover:shadow-xl transition-all duration-300"
      >
        Book Your Table
      </Button>

      <Dialog open={isOpen} onOpenChange={handleOpenChange}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <Calendar className="h-6 w-6 text-purple-600" />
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
