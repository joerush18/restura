"use client";

import { useEffect, useState } from "react";
import BookingTable from "@restura/components/dashboard/bookings/BookingTable";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@restura/components/ui/card";
import { Skeleton } from "@restura/components/ui/skeleton";
import { Calendar, CheckCircle, AlertCircle, Clock, Users } from "lucide-react";
import useBusiness from "@restura/hooks/useBusiness";
import { showBookingNotification } from "@restura/lib/utils/toast-utils";

interface Booking {
  id: string;
  bookingNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  numberOfGuests: number;
  bookingDate: string;
  startTime: string;
  endTime: string;
  status: "PENDING" | "CONFIRMED" | "CANCELLED" | "COMPLETED" | "NO_SHOW";
  specialRequests?: string;
  createdAt: Date;
  updatedAt: Date;
}

const BookingsPage = () => {
  const { businessId } = useBusiness();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastBookingId, setLastBookingId] = useState<string | null>(null);

  // Polling for new bookings
  useEffect(() => {
    let interval: NodeJS.Timeout;
    const fetchBookings = async () => {
      if (!businessId) return;
      try {
        const response = await fetch(`/api/bookings?businessId=${businessId}`);
        const data = await response.json();
        const fetchedBookings = data.bookings || [];

        // Check for new booking
        if (
          fetchedBookings.length > 0 &&
          fetchedBookings[0].id !== lastBookingId
        ) {
          if (lastBookingId) {
            // New booking detected
            const newBooking = fetchedBookings[0];
            showBookingNotification(
              newBooking.startTime,
              newBooking.numberOfGuests
            );
          }
          setLastBookingId(fetchedBookings[0].id);
        }
        setBookings(fetchedBookings as Booking[]);
        setLoading(false);
      } catch (error) {
        setLoading(false);
      }
    };
    fetchBookings();
    interval = setInterval(fetchBookings, 5000);
    return () => clearInterval(interval);
  }, [businessId, lastBookingId]);

  // Calculate statistics
  const todayBookings = bookings.filter((booking) => {
    const bookingDate = new Date(booking.bookingDate);
    const today = new Date();
    return bookingDate.toDateString() === today.toDateString();
  });

  const confirmedBookings = bookings.filter(
    (booking) => booking.status === "CONFIRMED"
  );

  const pendingBookings = bookings.filter(
    (booking) => booking.status === "PENDING"
  );

  const totalGuests = bookings.reduce(
    (total, booking) => total + booking.numberOfGuests,
    0
  );

  const completionRate =
    bookings.length > 0
      ? Math.round((confirmedBookings.length / bookings.length) * 100)
      : 0;

  return (
    <div className="space-y-8">
      {/* Modern Header with Info */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-500 to-indigo-500 text-white px-4 py-2 rounded-full text-sm font-medium">
            <Calendar className="h-4 w-4" />
            Booking Management
          </div>
        </div>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Restaurant Bookings
          </h1>
          <p className="text-gray-600 mt-2">
            Manage customer reservations, track booking status, and ensure
            smooth dining experiences. Monitor real-time booking updates and
            customer preferences.
          </p>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="flex items-center gap-4 p-6 bg-gradient-to-br from-green-50 to-emerald-50 border-0 shadow-md hover:shadow-lg transition-all duration-200">
          <div className="flex items-center justify-center h-12 w-12 rounded-xl bg-gradient-to-br from-green-400 to-emerald-500 shadow-md">
            <Calendar className="h-6 w-6 text-white" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-green-700 mb-1">
              Today&apos;s Bookings
            </p>
            {loading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <p className="text-2xl font-bold text-green-900 leading-none">
                {todayBookings.length}
              </p>
            )}
            <p className="text-xs text-green-600 mt-1">Real-time data</p>
          </div>
        </Card>

        <Card className="flex items-center gap-4 p-6 bg-gradient-to-br from-blue-50 to-indigo-50 border-0 shadow-md hover:shadow-lg transition-all duration-200">
          <div className="flex items-center justify-center h-12 w-12 rounded-xl bg-gradient-to-br from-blue-400 to-indigo-500 shadow-md">
            <CheckCircle className="h-6 w-6 text-white" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-blue-700 mb-1">
              Confirmed Bookings
            </p>
            {loading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <p className="text-2xl font-bold text-blue-900 leading-none">
                {confirmedBookings.length}
              </p>
            )}
            <p className="text-xs text-blue-600 mt-1">
              {completionRate}% confirmation rate
            </p>
          </div>
        </Card>

        <Card className="flex items-center gap-4 p-6 bg-gradient-to-br from-orange-50 to-red-50 border-0 shadow-md hover:shadow-lg transition-all duration-200">
          <div className="flex items-center justify-center h-12 w-12 rounded-xl bg-gradient-to-br from-orange-400 to-red-400 shadow-md">
            <AlertCircle className="h-6 w-6 text-white" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-orange-700 mb-1">
              Pending Bookings
            </p>
            {loading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <p className="text-2xl font-bold text-orange-900 leading-none">
                {pendingBookings.length}
              </p>
            )}
            <p className="text-xs text-orange-600 mt-1">Requires attention</p>
          </div>
        </Card>

        <Card className="flex items-center gap-4 p-6 bg-gradient-to-br from-purple-50 to-violet-50 border-0 shadow-md hover:shadow-lg transition-all duration-200">
          <div className="flex items-center justify-center h-12 w-12 rounded-xl bg-gradient-to-br from-purple-400 to-violet-500 shadow-md">
            <Users className="h-6 w-6 text-white" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-purple-700 mb-1">
              Total Guests
            </p>
            {loading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <p className="text-2xl font-bold text-purple-900 leading-none">
                {totalGuests}
              </p>
            )}
            <p className="text-xs text-purple-600 mt-1">All time</p>
          </div>
        </Card>
      </div>

      {/* Bookings Table */}
      <BookingTable businessId={businessId} />
    </div>
  );
};

export default BookingsPage;
