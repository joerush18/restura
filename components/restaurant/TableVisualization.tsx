"use client";

import React, { useState, useEffect } from "react";
import { Card, CardContent } from "@restura/components/ui/card";
import { Badge } from "@restura/components/ui/badge";
import { Users, Clock, MapPin, CheckCircle, XCircle } from "lucide-react";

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

interface TableVisualizationProps {
  businessId: string;
  selectedDate: string;
  selectedTime: string;
  onTableSelect: (table: Table) => void;
  selectedTable?: Table | null;
  numberOfGuests?: number;
}

const TableVisualization = ({
  businessId,
  selectedDate,
  selectedTime,
  onTableSelect,
  selectedTable,
  numberOfGuests = 2,
}: TableVisualizationProps) => {
  const [tables, setTables] = useState<Table[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (selectedDate && selectedTime) {
      fetchTablesAndBookings();
    }
  }, [selectedDate, selectedTime]);

  const fetchTablesAndBookings = async () => {
    try {
      setLoading(true);
      const [tablesResponse, bookingsResponse] = await Promise.all([
        fetch(`/api/tables?businessId=${businessId}`),
        fetch(`/api/bookings?businessId=${businessId}&date=${selectedDate}`),
      ]);

      const tablesData = await tablesResponse.json();
      const bookingsData = await bookingsResponse.json();

      setTables(tablesData.tables || []);
      setBookings(bookingsData.bookings || []);
    } catch (error) {
      console.error("Error fetching tables and bookings:", error);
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

  const getTableColor = (table: Table) => {
    const status = getTableStatus(table);
    const isSelected = selectedTable?.id === table.id;
    const isSuitable = table.capacity >= numberOfGuests;

    if (isSelected) {
      return "bg-blue-500 text-white border-blue-600 shadow-lg";
    }

    if (!isSuitable) {
      return "bg-gray-400 text-white border-gray-500 opacity-50";
    }

    switch (status) {
      case "occupied":
        return "bg-red-500 text-white border-red-600";
      case "available":
        return "bg-green-500 text-white border-green-600 hover:shadow-lg";
      default:
        return "bg-gray-400 text-white border-gray-500";
    }
  };

  const getAvailableTables = () => {
    return tables.filter(
      (table) =>
        getTableStatus(table) === "available" &&
        table.capacity >= numberOfGuests
    );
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

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg">Loading table layout...</div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Select Your Table</h3>
        <div className="flex gap-2 text-sm">
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 bg-green-500 rounded"></div>
            <span>Available</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 bg-red-500 rounded"></div>
            <span>Occupied</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 bg-blue-500 rounded"></div>
            <span>Selected</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 bg-gray-400 rounded"></div>
            <span>Too Small</span>
          </div>
        </div>
      </div>

      {/* Availability Summary */}
      <div className="grid grid-cols-4 gap-4">
        <Card className="bg-gradient-to-r from-green-50 to-emerald-50 border-green-200">
          <CardContent className="p-3 text-center">
            <div className="text-2xl font-bold text-green-600">
              {getAvailableTables().length}
            </div>
            <div className="text-xs text-green-700 font-medium">
              Available Tables
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-r from-red-50 to-pink-50 border-red-200">
          <CardContent className="p-3 text-center">
            <div className="text-2xl font-bold text-red-600">
              {getOccupiedTables().length}
            </div>
            <div className="text-xs text-red-700 font-medium">
              Occupied Tables
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200">
          <CardContent className="p-3 text-center">
            <div className="text-2xl font-bold text-blue-600">
              {getAvailableCapacity()}
            </div>
            <div className="text-xs text-blue-700 font-medium">
              Available Seats
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-r from-purple-50 to-violet-50 border-purple-200">
          <CardContent className="p-3 text-center">
            <div className="text-2xl font-bold text-purple-600">
              {getTotalCapacity()}
            </div>
            <div className="text-xs text-purple-700 font-medium">
              Total Capacity
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="relative w-full h-96 bg-gradient-to-b from-gray-50 to-gray-100 rounded-lg border-2 border-dashed border-gray-300 overflow-hidden">
        {/* Restaurant Layout Background */}
        <div className="absolute inset-0 bg-gradient-to-b from-green-50 to-emerald-50 opacity-50"></div>

        {/* Tables with better positioning */}
        {tables.map((table) => {
          const status = getTableStatus(table);
          const isSelected = selectedTable?.id === table.id;
          const isSuitable = table.capacity >= numberOfGuests;

          return (
            <div
              key={table.id}
              className={`absolute w-20 h-20 rounded-lg border-2 flex flex-col items-center justify-center text-xs font-medium cursor-pointer transition-all duration-200 hover:scale-105 ${
                status === "available" && isSuitable && !isSelected
                  ? "hover:shadow-lg"
                  : ""
              } ${getTableColor(table)}`}
              style={{
                left: `${table.positionX}%`,
                top: `${table.positionY}%`,
              }}
              onClick={() =>
                status === "available" && isSuitable && onTableSelect(table)
              }
              title={`${table.name} (${table.capacity} seats) - ${status}${
                !isSuitable ? " - Too small for your party" : ""
              }`}
            >
              <div className="text-center">
                <div className="font-bold">{table.name}</div>
                <div className="flex items-center justify-center gap-1 mt-1">
                  <Users className="h-3 w-3" />
                  <span>{table.capacity}</span>
                </div>
              </div>
            </div>
          );
        })}

        {/* Restaurant Features */}
        <div className="absolute bottom-4 left-4 bg-white/80 backdrop-blur-sm rounded-lg p-3">
          <div className="flex items-center gap-2 text-sm">
            <MapPin className="h-4 w-4 text-gray-600" />
            <span className="font-medium">Restaurant Layout</span>
          </div>
        </div>

        {/* Time Display */}
        <div className="absolute top-4 right-4 bg-white/80 backdrop-blur-sm rounded-lg p-3">
          <div className="flex items-center gap-2 text-sm">
            <Clock className="h-4 w-4 text-gray-600" />
            <span className="font-medium">{selectedTime}</span>
          </div>
        </div>

        {/* Guest Count Display */}
        <div className="absolute top-4 left-4 bg-white/80 backdrop-blur-sm rounded-lg p-3">
          <div className="flex items-center gap-2 text-sm">
            <Users className="h-4 w-4 text-gray-600" />
            <span className="font-medium">{numberOfGuests} Guests</span>
          </div>
        </div>
      </div>

      {/* Table Information */}
      {selectedTable && (
        <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-semibold text-blue-900">
                  {selectedTable.name}
                </h4>
                <p className="text-sm text-blue-700">
                  {selectedTable.capacity}{" "}
                  {selectedTable.capacity === 1 ? "seat" : "seats"} available
                </p>
                <p className="text-xs text-blue-600 mt-1">
                  Perfect for your party of {numberOfGuests}
                </p>
              </div>
              <Badge className="bg-blue-100 text-blue-800">Selected</Badge>
            </div>
          </CardContent>
        </Card>
      )}

      {/* No suitable tables message */}
      {getAvailableTables().length === 0 && tables.length > 0 && (
        <Card className="bg-gradient-to-r from-yellow-50 to-orange-50 border-yellow-200">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <XCircle className="h-5 w-5 text-yellow-600 mt-0.5" />
              <div>
                <h4 className="font-semibold text-yellow-800">
                  No Suitable Tables Available
                </h4>
                <p className="text-sm text-yellow-700 mt-1">
                  All available tables are too small for your party of{" "}
                  {numberOfGuests}. Please try a different time or contact us
                  for special arrangements.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default TableVisualization;
