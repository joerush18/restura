"use client";

import React, { useState } from "react";
import {
  Users,
  Clock,
  Calendar,
  Phone,
  CheckCircle,
  Star,
  Sparkles,
} from "lucide-react";
import BookingModal from "./BookingModal";

interface PublicTableLayoutProps {
  business: any;
}

const PublicTableLayout = ({ business }: PublicTableLayoutProps) => {
  const [showBookingModal, setShowBookingModal] = useState(false);

  const handleBookingSuccess = () => {
    // No additional popup needed - just the toast from BookingModal is sufficient
    // Booking completed successfully
  };

  return (
    <section className="py-20 bg-background relative overflow-hidden">

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Modern Header */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center space-x-3 mb-6">
            <div className="p-3 bg-primary rounded-xl shadow-soft">
              <Calendar className="h-6 w-6 text-primary-foreground" />
            </div>
            <span className="text-primary font-semibold text-lg">
              Book Your Table
            </span>
          </div>
          <h2 className="text-5xl font-bold text-foreground mb-6">
            Make a <span className="text-primary">Reservation</span>
          </h2>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
            Choose your preferred date, time, and number of guests. We&apos;ll
            allocate the perfect table when you arrive.
          </p>
        </div>

        {/* Booking Information Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
          <div className="text-center p-8 bg-card rounded-2xl shadow-soft border border-border">
            <div className="flex items-center justify-center w-16 h-16 bg-primary/10 rounded-full mx-auto mb-6">
              <CheckCircle className="h-8 w-8 text-primary" />
            </div>
            <h3 className="text-xl font-bold text-foreground mb-3">
              Easy Booking
            </h3>
            <p className="text-muted-foreground">
              Select your preferences and we&apos;ll handle the rest
            </p>
          </div>

          <div className="text-center p-8 bg-card rounded-2xl shadow-soft border border-border">
            <div className="flex items-center justify-center w-16 h-16 bg-[hsl(var(--chart-3))]/10 rounded-full mx-auto mb-6">
              <Users className="h-8 w-8 text-[hsl(var(--chart-3))]" />
            </div>
            <h3 className="text-xl font-bold text-foreground mb-3">
              Flexible Seating
            </h3>
            <p className="text-muted-foreground">
              Table allocation based on your group size and preferences
            </p>
          </div>

          <div className="text-center p-8 bg-card rounded-2xl shadow-soft border border-border">
            <div className="flex items-center justify-center w-16 h-16 bg-[hsl(var(--chart-2))]/10 rounded-full mx-auto mb-6">
              <Star className="h-8 w-8 text-[hsl(var(--chart-2))]" />
            </div>
            <h3 className="text-xl font-bold text-foreground mb-3">
              Special Requests
            </h3>
            <p className="text-muted-foreground">
              Let us know your preferences and we&apos;ll accommodate
            </p>
          </div>
        </div>

        {/* Booking Process Information */}
        <div className="bg-card rounded-2xl shadow-soft border border-border p-8 mb-16">
          <div className="text-center space-y-8">
            <div className="inline-flex items-center space-x-3 mb-6">
              <div className="p-3 bg-primary rounded-xl shadow-soft">
                <Sparkles className="h-6 w-6 text-primary-foreground" />
              </div>
              <span className="text-primary font-semibold text-lg">
                How It Works
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
              <div className="text-center space-y-4">
                <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
                  <span className="text-primary font-bold text-xl">1</span>
                </div>
                <h4 className="font-semibold text-foreground">
                  Choose Date & Time
                </h4>
                <p className="text-muted-foreground">
                  Pick your preferred date and arrival time
                </p>
              </div>

              <div className="text-center space-y-4">
                <div className="w-16 h-16 bg-[hsl(var(--chart-3))]/10 rounded-full flex items-center justify-center mx-auto">
                  <span className="text-[hsl(var(--chart-3))] font-bold text-xl">
                    2
                  </span>
                </div>
                <h4 className="font-semibold text-foreground">Select Guests</h4>
                <p className="text-muted-foreground">
                  Tell us how many people are in your party
                </p>
              </div>

              <div className="text-center space-y-4">
                <div className="w-16 h-16 bg-[hsl(var(--chart-2))]/10 rounded-full flex items-center justify-center mx-auto">
                  <span className="text-[hsl(var(--chart-2))] font-bold text-xl">
                    3
                  </span>
                </div>
                <h4 className="font-semibold text-foreground">Add Preferences</h4>
                <p className="text-muted-foreground">
                  Include any special requests or preferences
                </p>
              </div>

              <div className="text-center space-y-4">
                <div className="w-16 h-16 bg-[hsl(var(--chart-4))]/10 rounded-full flex items-center justify-center mx-auto">
                  <span className="text-[hsl(var(--chart-4))] font-bold text-xl">
                    4
                  </span>
                </div>
                <h4 className="font-semibold text-foreground">Get Confirmed</h4>
                <p className="text-muted-foreground">
                  We&apos;ll confirm and allocate your table
                </p>
              </div>
            </div>

            {/* Important Information */}
            <div className="bg-primary/5 border border-primary/20 rounded-xl p-6 mt-8">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-primary-foreground text-sm font-bold">
                    !
                  </span>
                </div>
                <div className="text-left">
                  <h4 className="font-semibold text-foreground mb-3">
                    Important Information
                  </h4>
                  <ul className="text-sm text-muted-foreground space-y-2">
                    <li>• Bookings must be made at least 2 hours in advance</li>
                    <li>• Table allocation happens when you arrive</li>
                    <li>
                      • We&apos;ll do our best to accommodate your preferences
                    </li>
                    <li>• Please arrive 5 minutes before your booking time</li>
                    <li>• For same-day bookings, please call us directly</li>
                  </ul>
                  <div className="mt-4 text-xs text-primary">
                    <p className="flex items-center gap-2">
                      <Phone className="h-3 w-3" />
                      <span className="font-medium">
                        {business?.phone || "Contact us"}
                      </span>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Booking Button */}
        <div className="text-center mb-16">
          <BookingModal
            business={business}
            onSuccess={handleBookingSuccess}
            isOpen={showBookingModal}
            onOpenChange={setShowBookingModal}
          />
        </div>

        {/* Restaurant Features */}
        <div className="bg-muted rounded-2xl p-8 border border-border">
          <div className="text-center space-y-8">
            <div className="inline-flex items-center space-x-3 mb-6">
              <div className="p-3 bg-primary rounded-xl shadow-soft">
                <Star className="h-6 w-6 text-primary-foreground" />
              </div>
              <span className="text-primary font-semibold text-lg">
                Why Choose Us?
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="text-left space-y-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center">
                    <CheckCircle className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-foreground">
                      Flexible Seating
                    </h4>
                    <p className="text-muted-foreground">
                      We&apos;ll find the perfect table for your group size and
                      preferences
                    </p>
                  </div>
                </div>
              </div>

              <div className="text-left space-y-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-[hsl(var(--chart-3))]/10 rounded-xl flex items-center justify-center">
                    <Clock className="h-6 w-6 text-[hsl(var(--chart-3))]" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-foreground">
                      Convenient Timing
                    </h4>
                    <p className="text-muted-foreground">
                      Choose from multiple time slots throughout the day
                    </p>
                  </div>
                </div>
              </div>

              <div className="text-left space-y-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-[hsl(var(--chart-2))]/10 rounded-xl flex items-center justify-center">
                    <Star className="h-6 w-6 text-[hsl(var(--chart-2))]" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-foreground">
                      Special Requests
                    </h4>
                    <p className="text-muted-foreground">
                      Let us know about dietary restrictions or special
                      occasions
                    </p>
                  </div>
                </div>
              </div>

              <div className="text-left space-y-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-[hsl(var(--chart-4))]/10 rounded-xl flex items-center justify-center">
                    <Users className="h-6 w-6 text-[hsl(var(--chart-4))]" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-foreground">
                      Group Friendly
                    </h4>
                    <p className="text-muted-foreground">
                      Perfect for families, friends, and special celebrations
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default PublicTableLayout;
