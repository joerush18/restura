"use client";

import React, { useState, useEffect } from "react";
import { Card, CardContent } from "@restura/components/ui/card";
import { Badge } from "@restura/components/ui/badge";
import { Button } from "@restura/components/ui/button";
import {
  Users,
  Clock,
  MapPin,
  Calendar,
  Phone,
  Mail,
  CheckCircle,
  XCircle,
  TrendingUp,
  Star,
  Sparkles,
} from "lucide-react";
import { useToast } from "@restura/components/ui/use-toast";
import BookingModal from "./BookingModal";

interface PublicTableLayoutProps {
  business: any;
}

const PublicTableLayout = ({ business }: PublicTableLayoutProps) => {
  const [showBookingModal, setShowBookingModal] = useState(false);
  const { toast } = useToast();

  const handleBookingSuccess = () => {
    // No additional popup needed - just the toast from BookingModal is sufficient
    // Booking completed successfully
  };

  return (
    <section className="py-20 bg-gradient-to-br from-white via-gray-50 to-white relative overflow-hidden">
      {/* Background Decoration */}
      <div className="absolute inset-0 bg-gradient-to-br from-green-50/30 via-transparent to-emerald-50/30"></div>
      <div className="absolute top-0 left-1/4 w-72 h-72 bg-gradient-to-br from-green-200/20 to-emerald-200 rounded-full blur-3xl"></div>
      <div className="absolute bottom-0 right-1/4 w-80 h-80 bg-gradient-to-br from-emerald-200 to-green-200 rounded-full blur-3xl"></div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Modern Header */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center space-x-3 mb-6">
            <div className="p-3 bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl shadow-lg">
              <Calendar className="h-6 w-6 text-white" />
            </div>
            <span className="text-green-600 font-semibold text-lg">
              Book Your Table
            </span>
          </div>
          <h2 className="text-5xl font-bold text-gray-900 mb-6">
            Make a{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-green-500 to-emerald-500">
              Reservation
            </span>
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed">
            Choose your preferred date, time, and number of guests. We&apos;ll
            allocate the perfect table when you arrive.
          </p>
        </div>

        {/* Booking Information Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
          <div className="text-center p-8 bg-white rounded-2xl shadow-lg border border-gray-100">
            <div className="flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mx-auto mb-6">
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-3">
              Easy Booking
            </h3>
            <p className="text-gray-600">
              Select your preferences and we&apos;ll handle the rest
            </p>
          </div>

          <div className="text-center p-8 bg-white rounded-2xl shadow-lg border border-gray-100">
            <div className="flex items-center justify-center w-16 h-16 bg-blue-100 rounded-full mx-auto mb-6">
              <Users className="h-8 w-8 text-blue-600" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-3">
              Flexible Seating
            </h3>
            <p className="text-gray-600">
              Table allocation based on your group size and preferences
            </p>
          </div>

          <div className="text-center p-8 bg-white rounded-2xl shadow-lg border border-gray-100">
            <div className="flex items-center justify-center w-16 h-16 bg-purple-100 rounded-full mx-auto mb-6">
              <Star className="h-8 w-8 text-purple-600" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-3">
              Special Requests
            </h3>
            <p className="text-gray-600">
              Let us know your preferences and we&apos;ll accommodate
            </p>
          </div>
        </div>

        {/* Booking Process Information */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-8 mb-16">
          <div className="text-center space-y-8">
            <div className="inline-flex items-center space-x-3 mb-6">
              <div className="p-3 bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl shadow-lg">
                <Sparkles className="h-6 w-6 text-white" />
              </div>
              <span className="text-green-600 font-semibold text-lg">
                How It Works
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
              <div className="text-center space-y-4">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                  <span className="text-green-600 font-bold text-xl">1</span>
                </div>
                <h4 className="font-semibold text-gray-900">
                  Choose Date & Time
                </h4>
                <p className="text-gray-600">
                  Pick your preferred date and arrival time
                </p>
              </div>

              <div className="text-center space-y-4">
                <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto">
                  <span className="text-blue-600 font-bold text-xl">2</span>
                </div>
                <h4 className="font-semibold text-gray-900">Select Guests</h4>
                <p className="text-gray-600">
                  Tell us how many people are in your party
                </p>
              </div>

              <div className="text-center space-y-4">
                <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto">
                  <span className="text-purple-600 font-bold text-xl">3</span>
                </div>
                <h4 className="font-semibold text-gray-900">Add Preferences</h4>
                <p className="text-gray-600">
                  Include any special requests or preferences
                </p>
              </div>

              <div className="text-center space-y-4">
                <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mx-auto">
                  <span className="text-orange-600 font-bold text-xl">4</span>
                </div>
                <h4 className="font-semibold text-gray-900">Get Confirmed</h4>
                <p className="text-gray-600">
                  We&apos;ll confirm and allocate your table
                </p>
              </div>
            </div>

            {/* Important Information */}
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-6 mt-8">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-white text-sm font-bold">!</span>
                </div>
                <div className="text-left">
                  <h4 className="font-semibold text-blue-800 mb-3">
                    Important Information
                  </h4>
                  <ul className="text-sm text-blue-700 space-y-2">
                    <li>• Bookings must be made at least 2 hours in advance</li>
                    <li>• Table allocation happens when you arrive</li>
                    <li>
                      • We&apos;ll do our best to accommodate your preferences
                    </li>
                    <li>• Please arrive 5 minutes before your booking time</li>
                    <li>• For same-day bookings, please call us directly</li>
                  </ul>
                  <div className="mt-4 text-xs text-blue-600">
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
        <div className="bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50 rounded-2xl p-8 border border-amber-200">
          <div className="text-center space-y-8">
            <div className="inline-flex items-center space-x-3 mb-6">
              <div className="p-3 bg-gradient-to-br from-amber-500 to-orange-500 rounded-xl shadow-lg">
                <Star className="h-6 w-6 text-white" />
              </div>
              <span className="text-amber-600 font-semibold text-lg">
                Why Choose Us?
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="text-left space-y-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                    <CheckCircle className="h-6 w-6 text-green-600" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900">
                      Flexible Seating
                    </h4>
                    <p className="text-gray-600">
                      We&apos;ll find the perfect table for your group size and
                      preferences
                    </p>
                  </div>
                </div>
              </div>

              <div className="text-left space-y-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                    <Clock className="h-6 w-6 text-blue-600" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900">
                      Convenient Timing
                    </h4>
                    <p className="text-gray-600">
                      Choose from multiple time slots throughout the day
                    </p>
                  </div>
                </div>
              </div>

              <div className="text-left space-y-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
                    <Star className="h-6 w-6 text-purple-600" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900">
                      Special Requests
                    </h4>
                    <p className="text-gray-600">
                      Let us know about dietary restrictions or special
                      occasions
                    </p>
                  </div>
                </div>
              </div>

              <div className="text-left space-y-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center">
                    <Users className="h-6 w-6 text-orange-600" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900">
                      Group Friendly
                    </h4>
                    <p className="text-gray-600">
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
