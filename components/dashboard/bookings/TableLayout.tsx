"use client";

import React, { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@restura/components/ui/card";
import { Badge } from "@restura/components/ui/badge";
import { Input } from "@restura/components/ui/input";
import { Label } from "@restura/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@restura/components/ui/dialog";
import {
  Calendar,
  Clock,
  Users,
  CheckCircle,
  XCircle,
  MapPin,
  BarChart3,
} from "lucide-react";
import { useToast } from "@restura/components/ui/use-toast";
import BookingModal from "@restura/components/restaurant/BookingModal";

interface Table {
  id: string;
  name: string;
  capacity: number;
  positionX: number;
  positionY: number;
  isActive: boolean;
}

interface Booking {
  id: string;
  bookingNumber: string;
  customerName: string;
  numberOfGuests: number;
  startTime: string;
  endTime: string;
  status: string;
  tableId?: string;
}

interface TableLayoutProps {
  businessId: string;
  tables: Table[];
}

const TableLayout = ({ businessId, tables }: TableLayoutProps) => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [selectedTime, setSelectedTime] = useState("");
  const [loading, setLoading] = useState(false);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [selectedTable, setSelectedTable] = useState<Table | null>(null);
  const { toast } = useToast();

  // Mock business data for BookingModal
  const business = {
    id: businessId,
    name: "Restaurant",
    phone: "+1234567890",
    email: "info@restaurant.com",
  };

  // Fetch bookings for selected date and time
  useEffect(() => {
    if (selectedDate && selectedTime) {
      fetchBookingsForDateTime();
    }
  }, [selectedDate, selectedTime]);

  const fetchBookingsForDateTime = async () => {
    try {
      setLoading(true);
      const response = await fetch(
        `/api/bookings?businessId=${businessId}&date=${selectedDate}`
      );
      const data = await response.json();
      setBookings(data.bookings || []);
    } catch (error) {
      console.error("Error fetching bookings:", error);
      toast({
        title: "Error",
        description: "Failed to fetch bookings",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const isTableOccupied = (tableId: string) => {
    return bookings.some(
      (booking) =>
        booking.tableId === tableId &&
        booking.status === "CONFIRMED" &&
        booking.startTime === selectedTime
    );
  };

  const getTableStatus = (table: Table) => {
    if (isTableOccupied(table.id)) {
      return "occupied";
    }
    return "available";
  };

  const getAvailableTimeSlots = () => {
    const slots = [];
    for (let hour = 9; hour <= 21; hour++) {
      slots.push(`${hour.toString().padStart(2, "0")}:00`);
      if (hour < 21) {
        slots.push(`${hour.toString().padStart(2, "0")}:30`);
      }
    }
    return slots;
  };

  const getAvailableTables = () => {
    return tables.filter((table) => getTableStatus(table) === "available");
  };

  const getOccupiedTables = () => {
    return tables.filter((table) => getTableStatus(table) === "occupied");
  };

  const getTotalCapacity = () => {
    return tables.reduce((total, table) => total + table.capacity, 0);
  };

  const getAvailableCapacity = () => {
    return getAvailableTables().reduce(
      (total, table) => total + table.capacity,
      0
    );
  };

  const getOccupiedCapacity = () => {
    return getOccupiedTables().reduce(
      (total, table) => total + table.capacity,
      0
    );
  };

  const handleTableClick = (table: Table) => {
    const status = getTableStatus(table);
    if (status === "available") {
      setSelectedTable(table);
      setShowBookingModal(true);
    } else {
      // Show occupied table info
      const tableBooking = bookings.find(
        (booking) =>
          booking.tableId === table.id && booking.startTime === selectedTime
      );
      toast({
        title: "Table Occupied",
        description: `Table ${table.name} is occupied by ${
          tableBooking?.customerName || "Unknown"
        } for ${selectedTime}`,
        variant: "destructive",
      });
    }
  };

  const handleBookingSuccess = () => {
    setShowBookingModal(false);
    setSelectedTable(null);
    // Refresh bookings
    fetchBookingsForDateTime();
    toast({
      title: "Booking Created",
      description: "The booking has been successfully created.",
    });
  };

  return (
    <div className="space-y-6">
      {/* Date and Time Selection */}
      <Card className="bg-gradient-to-r from-white to-gray-50 border-0 shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-purple-600" />
            Select Date & Time
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <Label>Select Date</Label>
              <Input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                min={new Date().toISOString().split("T")[0]}
                className="rounded-xl border-gray-200 focus:border-purple-500 h-12 text-lg"
              />
            </div>
            <div className="space-y-3">
              <Label>Select Time</Label>
              <select
                value={selectedTime}
                onChange={(e) => setSelectedTime(e.target.value)}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all h-12 text-lg"
              >
                <option value="">Choose a time</option>
                {getAvailableTimeSlots().map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 2-Hour Advance Booking Notice */}
          <div className="mt-6 bg-blue-50 border border-blue-200 rounded-xl p-4">
            <div className="flex items-start gap-3">
              <div className="w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-white text-xs font-bold">!</span>
              </div>
              <div>
                <h4 className="font-semibold text-blue-800 mb-1">
                  Advance Booking Required
                </h4>
                <p className="text-sm text-blue-700">
                  Please note that bookings must be made at least{" "}
                  <strong>2 hours in advance</strong>. This ensures we can
                  properly prepare for your visit and provide the best dining
                  experience.
                </p>
                <p className="text-xs text-blue-600 mt-2">
                  For same-day bookings, please call us directly at{" "}
                  {business?.phone || "our restaurant"}.
                </p>
              </div>
            </div>
          </div>
          {selectedDate && selectedTime && (
            <div className="mt-3 p-3 bg-purple-50 rounded-lg">
              <div className="text-center">
                <p className="text-sm text-purple-600">Selected Date & Time</p>
                <p className="font-semibold text-purple-900">
                  {new Date(selectedDate).toLocaleDateString("en-US", {
                    weekday: "long",
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}{" "}
                  at {selectedTime}
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Statistics Cards */}
      {selectedDate && selectedTime && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card className="bg-gradient-to-r from-green-50 to-emerald-50 border-green-200">
            <CardContent className="p-6 text-center">
              <div className="flex items-center justify-center w-12 h-12 bg-green-100 rounded-full mx-auto mb-4">
                <CheckCircle className="h-6 w-6 text-green-600" />
              </div>
              <div className="text-3xl font-bold text-green-600">
                {getAvailableTables().length}
              </div>
              <div className="text-sm text-green-700 font-medium">
                Available Tables
              </div>
              <div className="text-xs text-green-600 mt-1">
                {getAvailableCapacity()} total seats
              </div>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-r from-red-50 to-pink-50 border-red-200">
            <CardContent className="p-6 text-center">
              <div className="flex items-center justify-center w-12 h-12 bg-red-100 rounded-full mx-auto mb-4">
                <XCircle className="h-6 w-6 text-red-600" />
              </div>
              <div className="text-3xl font-bold text-red-600">
                {getOccupiedTables().length}
              </div>
              <div className="text-sm text-red-700 font-medium">
                Occupied Tables
              </div>
              <div className="text-xs text-red-600 mt-1">
                {getOccupiedCapacity()} seats taken
              </div>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200">
            <CardContent className="p-6 text-center">
              <div className="flex items-center justify-center w-12 h-12 bg-blue-100 rounded-full mx-auto mb-4">
                <Users className="h-6 w-6 text-blue-600" />
              </div>
              <div className="text-3xl font-bold text-blue-600">
                {getTotalCapacity()}
              </div>
              <div className="text-sm text-blue-700 font-medium">
                Total Capacity
              </div>
              <div className="text-xs text-blue-600 mt-1">
                All restaurant seats
              </div>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-r from-purple-50 to-violet-50 border-purple-200">
            <CardContent className="p-6 text-center">
              <div className="flex items-center justify-center w-12 h-12 bg-purple-100 rounded-full mx-auto mb-4">
                <BarChart3 className="h-6 w-6 text-purple-600" />
              </div>
              <div className="text-3xl font-bold text-purple-600">
                {Math.round(
                  (getAvailableCapacity() / getTotalCapacity()) * 100
                )}
                %
              </div>
              <div className="text-sm text-purple-700 font-medium">
                Availability
              </div>
              <div className="text-xs text-purple-600 mt-1">
                Seats available
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Table Layout */}
      {selectedDate && selectedTime && (
        <Card className="bg-gradient-to-r from-white to-gray-50 border-0 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-blue-600" />
              Table Layout - {selectedDate} at {selectedTime}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {/* Creative Restaurant Layout */}
            <div className="relative w-full h-[500px] bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50 rounded-3xl border-2 border-dashed border-amber-200 overflow-hidden">
              {/* Restaurant Floor Pattern */}
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(0,0,0,0.05)_1px,transparent_0)] bg-[length:20px_20px]"></div>

              {/* Decorative Restaurant Elements */}
              <div className="absolute top-4 left-4 w-16 h-16 bg-gradient-to-br from-amber-400 to-orange-500 rounded-full flex items-center justify-center shadow-lg">
                <span className="text-white font-bold text-xs">ENTRANCE</span>
              </div>

              <div className="absolute bottom-4 right-4 w-20 h-12 bg-gradient-to-br from-blue-400 to-indigo-500 rounded-lg flex items-center justify-center shadow-lg">
                <span className="text-white font-bold text-xs">KITCHEN</span>
              </div>

              {/* Tables with Realistic Shapes */}
              {tables.map((table) => {
                const status = getTableStatus(table);
                const isOccupied = status === "occupied";

                // Create more realistic table positions based on table name
                const getTablePosition = (tableName: string) => {
                  const positions = {
                    "Table 1": { left: "15%", top: "20%" },
                    "Table 2": { left: "35%", top: "25%" },
                    "Table 3": { left: "55%", top: "30%" },
                    "Table 4": { left: "75%", top: "20%" },
                    "Table 5": { left: "20%", top: "50%" },
                    "Table 6": { left: "40%", top: "55%" },
                    "Table 7": { left: "60%", top: "60%" },
                    "Table 8": { left: "80%", top: "50%" },
                    "Table 9": { left: "30%", top: "80%" },
                    "Table 10": { left: "50%", top: "85%" },
                    "Table 11": { left: "70%", top: "80%" },
                    "Table 12": { left: "45%", top: "15%" },
                  };
                  return (
                    positions[tableName as keyof typeof positions] || {
                      left: `${table.positionX}%`,
                      top: `${table.positionY}%`,
                    }
                  );
                };

                const position = getTablePosition(table.name);

                // Get table shape and size based on capacity
                const getTableShape = (capacity: number) => {
                  if (capacity <= 2)
                    return { shape: "round", size: "w-12 h-12", icon: "🟢" };
                  if (capacity <= 4)
                    return { shape: "round", size: "w-16 h-16", icon: "🟡" };
                  if (capacity <= 6)
                    return { shape: "round", size: "w-20 h-20", icon: "🟠" };
                  return { shape: "rect", size: "w-24 h-16", icon: "🔴" };
                };

                const tableShape = getTableShape(table.capacity);

                // Get booking info for occupied tables
                const tableBooking = bookings.find(
                  (booking) =>
                    booking.tableId === table.id &&
                    booking.startTime === selectedTime
                );

                return (
                  <div
                    key={table.id}
                    className={`absolute transition-all duration-300 hover:scale-110 cursor-pointer group ${
                      isOccupied ? "opacity-60" : "hover:scale-110"
                    }`}
                    style={{
                      left: position.left,
                      top: position.top,
                    }}
                    title={`${table.name} (${table.capacity} seats) - ${
                      isOccupied
                        ? `Occupied by ${tableBooking?.customerName}`
                        : "Available"
                    }`}
                    onClick={() => handleTableClick(table)}
                  >
                    {/* Table Base */}
                    <div
                      className={`relative ${
                        isOccupied ? "animate-pulse" : ""
                      }`}
                    >
                      {/* Table Shadow */}
                      <div
                        className={`absolute -bottom-2 left-1/2 transform -translate-x-1/2 ${
                          tableShape.shape === "round"
                            ? "w-16 h-4 rounded-full"
                            : "w-20 h-4 rounded-lg"
                        } ${
                          isOccupied ? "bg-red-400/50" : "bg-green-400/50"
                        } blur-sm`}
                      ></div>

                      {/* Table Top */}
                      <div
                        className={`${tableShape.size} ${
                          tableShape.shape === "round"
                            ? "rounded-full"
                            : "rounded-lg"
                        } border-4 flex items-center justify-center text-2xl font-bold shadow-lg ${
                          isOccupied
                            ? "bg-gradient-to-br from-red-500 to-red-600 border-red-600 text-white"
                            : "bg-gradient-to-br from-green-500 to-emerald-500 border-green-600 text-white hover:shadow-xl"
                        }`}
                      >
                        {tableShape.icon}
                      </div>

                      {/* Table Legs */}
                      <div
                        className={`absolute -bottom-4 left-1/2 transform -translate-x-1/2 flex gap-1 ${
                          tableShape.shape === "round" ? "w-12" : "w-16"
                        }`}
                      >
                        <div
                          className={`w-2 h-4 ${
                            isOccupied ? "bg-red-600" : "bg-green-600"
                          } rounded-t-sm`}
                        ></div>
                        <div
                          className={`w-2 h-4 ${
                            isOccupied ? "bg-red-600" : "bg-green-600"
                          } rounded-t-sm`}
                        ></div>
                        <div
                          className={`w-2 h-4 ${
                            isOccupied ? "bg-red-600" : "bg-green-600"
                          } rounded-t-sm`}
                        ></div>
                        <div
                          className={`w-2 h-4 ${
                            isOccupied ? "bg-red-600" : "bg-green-600"
                          } rounded-t-sm`}
                        ></div>
                      </div>

                      {/* Table Info */}
                      <div
                        className={`absolute -bottom-16 left-1/2 transform -translate-x-1/2 text-center ${
                          isOccupied ? "text-red-600" : "text-green-600"
                        }`}
                      >
                        <div className="text-xs font-bold bg-white/90 backdrop-blur-sm px-2 py-1 rounded-full shadow-sm">
                          {table.name}
                        </div>
                        <div className="text-xs mt-1 flex items-center justify-center gap-1">
                          <Users className="h-3 w-3" />
                          {table.capacity}
                        </div>
                        {isOccupied && tableBooking && (
                          <div className="text-xs mt-1 bg-red-50 px-2 py-1 rounded-full border border-red-200">
                            {tableBooking.customerName}
                          </div>
                        )}
                        {!isOccupied && (
                          <div className="text-xs mt-1 opacity-80 bg-white/80 px-2 py-1 rounded-full">
                            Available
                          </div>
                        )}
                      </div>

                      {/* Hover Effect */}
                      {!isOccupied && (
                        <div
                          className={`absolute inset-0 ${
                            tableShape.shape === "round"
                              ? "rounded-full"
                              : "rounded-lg"
                          } bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300`}
                        ></div>
                      )}
                    </div>
                  </div>
                );
              })}

              {/* Restaurant Features with Better Positioning */}
              <div className="absolute bottom-8 left-8 bg-white/95 backdrop-blur-sm rounded-2xl p-4 shadow-xl border border-amber-200">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-gradient-to-r from-amber-500 to-orange-500 rounded-xl flex items-center justify-center">
                    <MapPin className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <div className="font-bold text-gray-900">
                      Restaurant Floor
                    </div>
                    <div className="text-xs text-gray-600">Admin view</div>
                  </div>
                </div>
              </div>

              {/* Capacity Display */}
              <div className="absolute top-8 left-8 bg-white/95 backdrop-blur-sm rounded-2xl p-4 shadow-xl border border-purple-200">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-violet-500 rounded-xl flex items-center justify-center">
                    <Users className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <div className="font-bold text-gray-900">
                      {getAvailableCapacity()}/{getTotalCapacity()}
                    </div>
                    <div className="text-xs text-gray-600">Available/Total</div>
                  </div>
                </div>
              </div>

              {/* Decorative Elements */}
              <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-32 h-32 bg-gradient-to-br from-amber-200/30 to-orange-200/30 rounded-full blur-3xl"></div>

              {/* Table Legend */}
              <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-white/95 backdrop-blur-sm rounded-xl p-3 shadow-lg border border-gray-200">
                <div className="flex items-center gap-4 text-xs">
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 bg-green-500 rounded-full"></div>
                    <span className="font-medium">Available</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 bg-red-500 rounded-full animate-pulse"></div>
                    <span className="font-medium">Occupied</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 bg-green-500 rounded-full"></div>
                    <span className="font-medium">2 seats</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 bg-green-500 rounded-full"></div>
                    <span className="font-medium">4 seats</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-green-500 rounded-full"></div>
                    <span className="font-medium">6+ seats</span>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Empty State */}
      {(!selectedDate || !selectedTime) && (
        <Card className="bg-gradient-to-r from-gray-50 to-white border-0 shadow-lg">
          <CardContent className="p-12 text-center">
            <div className="w-20 h-20 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full flex items-center justify-center mx-auto mb-6">
              <MapPin className="h-10 w-10 text-white" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-4">
              Select Date & Time
            </h3>
            <p className="text-gray-600 text-lg">
              Choose your preferred date and time above to view table
              availability
            </p>
          </CardContent>
        </Card>
      )}

      {/* Booking Modal */}
      {showBookingModal && selectedTable && (
        <Dialog open={showBookingModal} onOpenChange={setShowBookingModal}>
          <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-green-600" />
                Create Booking
              </DialogTitle>
            </DialogHeader>
            <BookingModal
              business={business}
              selectedTable={selectedTable}
              selectedDate={selectedDate}
              selectedTime={selectedTime}
              onSuccess={handleBookingSuccess}
              onClose={() => setShowBookingModal(false)}
              renderContentOnly={true}
            />
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};

export default TableLayout;
