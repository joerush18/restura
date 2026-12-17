"use client";

import { useEffect, useState } from "react";
import BookingTable, { type Booking } from "@restura/components/dashboard/bookings/BookingTable";
import {
  Card,
} from "@restura/components/ui/card";
import { Skeleton } from "@restura/components/ui/skeleton";
import { Calendar, CheckCircle, AlertCircle, Users } from "lucide-react";
import useBusiness from "@restura/hooks/useBusiness";
import { useLiveFeed } from "@restura/components/dashboard/live/LiveFeedProvider";

const BookingsPage = () => {
  const { businessId } = useBusiness();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const { bookingsVersion } = useLiveFeed();

  // Load once, then again whenever the live feed sees a booking created or changed.
  // The table below shares this list instead of fetching its own copy.
  useEffect(() => {
    if (!businessId) return;
    let cancelled = false;
    fetch(`/api/bookings?businessId=${businessId}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((data) => {
        if (!cancelled) setBookings(data.bookings || []);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [businessId, bookingsVersion]);

  const handleBookingUpdated = (id: string, status: Booking["status"]) =>
    setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, status } : b)));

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
            <p className={`mt-1 text-xs text-muted-foreground ${loading ? "invisible" : ""}`}>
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
            <p className={`mt-1 text-xs text-muted-foreground ${loading ? "invisible" : ""}`}>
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
            <p className={`mt-1 text-xs text-muted-foreground ${loading ? "invisible" : ""}`}>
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
            <p className={`mt-1 text-xs text-muted-foreground ${loading ? "invisible" : ""}`}>All time</p>
          </div>
        </Card>
      </div>

      {/* Bookings Table */}
      <BookingTable bookings={bookings} loading={loading} onBookingUpdated={handleBookingUpdated} />
    </div>
  );
};

export default BookingsPage;
