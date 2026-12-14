"use client";

import { useEffect, useState } from "react";
import BookingTable from "@restura/components/dashboard/bookings/BookingTable";
import {
  Card,
} from "@restura/components/ui/card";
import { Skeleton } from "@restura/components/ui/skeleton";
import { Calendar, CheckCircle, AlertCircle, Users } from "lucide-react";
import useBusiness from "@restura/hooks/useBusiness";
import { showBookingNotification } from "@restura/lib/utils/toast-utils";
import { POLL_INTERVAL_MS } from "@restura/lib/configs/polling";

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
      } catch {
        setLoading(false);
      }
    };

    const interval: NodeJS.Timeout = setInterval(fetchBookings, POLL_INTERVAL_MS);
    fetchBookings();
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
          <div className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
            <Calendar className="h-4 w-4" />
            Booking Management
          </div>
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">
            Restaurant Bookings
          </h1>
          <p className="text-muted-foreground mt-2">
            Manage customer reservations, track booking status, and ensure
            smooth dining experiences. Monitor real-time booking updates and
            customer preferences.
          </p>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="flex items-center gap-4 p-5 transition-shadow hover:shadow-elevated">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
            <Calendar className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <p className="mb-1 text-sm font-medium text-muted-foreground">
              Today&apos;s Bookings
            </p>
            {loading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <p className="text-2xl font-bold leading-none tracking-tight tabular-nums text-foreground">
                {todayBookings.length}
              </p>
            )}
            <p className="text-xs text-muted-foreground mt-1">
              Real-time data
            </p>
          </div>
        </Card>

        <Card className="flex items-center gap-4 p-5 transition-shadow hover:shadow-elevated">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-chart-3/10 text-chart-3">
            <CheckCircle className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <p className="mb-1 text-sm font-medium text-muted-foreground">
              Confirmed Bookings
            </p>
            {loading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <p className="text-2xl font-bold leading-none tracking-tight tabular-nums text-foreground">
                {confirmedBookings.length}
              </p>
            )}
            <p className="text-xs text-muted-foreground mt-1">
              {completionRate}% confirmation rate
            </p>
          </div>
        </Card>

        <Card className="flex items-center gap-4 p-5 transition-shadow hover:shadow-elevated">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-chart-2/10 text-chart-2">
            <AlertCircle className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <p className="mb-1 text-sm font-medium text-muted-foreground">
              Pending Bookings
            </p>
            {loading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <p className="text-2xl font-bold leading-none tracking-tight tabular-nums text-foreground">
                {pendingBookings.length}
              </p>
            )}
            <p className="text-xs text-muted-foreground mt-1">
              Requires attention
            </p>
          </div>
        </Card>

        <Card className="flex items-center gap-4 p-5 transition-shadow hover:shadow-elevated">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-chart-4/10 text-chart-4">
            <Users className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <p className="mb-1 text-sm font-medium text-muted-foreground">
              Total Guests
            </p>
            {loading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <p className="text-2xl font-bold leading-none tracking-tight tabular-nums text-foreground">
                {totalGuests}
              </p>
            )}
            <p className="text-xs text-muted-foreground mt-1">All time</p>
          </div>
        </Card>
      </div>

      {/* Bookings Table */}
      <BookingTable businessId={businessId} />
    </div>
  );
};

export default BookingsPage;
