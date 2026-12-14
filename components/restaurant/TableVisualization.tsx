"use client";

import React, { useState, useEffect } from "react";
import { Card, CardContent } from "@restura/components/ui/card";
import { Badge } from "@restura/components/ui/badge";
import { Users, Clock, MapPin, XCircle } from "lucide-react";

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
      return "bg-[hsl(var(--chart-3))] text-white border-[hsl(var(--chart-3))] shadow-elevated";
    }

    if (!isSuitable) {
      return "bg-muted-foreground/40 text-white border-muted-foreground/50 opacity-50";
    }

    switch (status) {
      case "occupied":
        return "bg-destructive text-destructive-foreground border-destructive";
      case "available":
        return "bg-primary text-primary-foreground border-primary hover:shadow-elevated";
      default:
        return "bg-muted-foreground/40 text-white border-muted-foreground/50";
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
        <h3 className="text-lg font-semibold text-foreground">
          Select Your Table
        </h3>
        <div className="flex gap-2 text-sm text-muted-foreground">
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 bg-primary rounded"></div>
            <span>Available</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 bg-destructive rounded"></div>
            <span>Occupied</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 bg-[hsl(var(--chart-3))] rounded"></div>
            <span>Selected</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 bg-muted-foreground/40 rounded"></div>
            <span>Too Small</span>
          </div>
        </div>
      </div>

      {/* Availability Summary */}
      <div className="grid grid-cols-4 gap-4">
        <Card className="bg-primary/5 border-primary/20">
          <CardContent className="p-3 text-center">
            <div className="text-2xl font-bold text-primary">
              {getAvailableTables().length}
            </div>
            <div className="text-xs text-primary font-medium">
              Available Tables
            </div>
          </CardContent>
        </Card>
        <Card className="bg-destructive/5 border-destructive/20">
          <CardContent className="p-3 text-center">
            <div className="text-2xl font-bold text-destructive">
              {getOccupiedTables().length}
            </div>
            <div className="text-xs text-destructive font-medium">
              Occupied Tables
            </div>
          </CardContent>
        </Card>
        <Card className="bg-[hsl(var(--chart-3))]/5 border-[hsl(var(--chart-3))]/20">
          <CardContent className="p-3 text-center">
            <div className="text-2xl font-bold text-[hsl(var(--chart-3))]">
              {getAvailableCapacity()}
            </div>
            <div className="text-xs text-[hsl(var(--chart-3))] font-medium">
              Available Seats
            </div>
          </CardContent>
        </Card>
        <Card className="bg-[hsl(var(--chart-5))]/5 border-[hsl(var(--chart-5))]/20">
          <CardContent className="p-3 text-center">
            <div className="text-2xl font-bold text-[hsl(var(--chart-5))]">
              {getTotalCapacity()}
            </div>
            <div className="text-xs text-[hsl(var(--chart-5))] font-medium">
              Total Capacity
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="relative w-full h-96 bg-muted rounded-lg border-2 border-dashed border-border overflow-hidden">
        {/* Restaurant Layout Background */}
        <div className="absolute inset-0 bg-primary/5"></div>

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
        <div className="absolute bottom-4 left-4 bg-card/80 backdrop-blur-sm rounded-lg p-3">
          <div className="flex items-center gap-2 text-sm">
            <MapPin className="h-4 w-4 text-muted-foreground" />
            <span className="font-medium text-foreground">
              Restaurant Layout
            </span>
          </div>
        </div>

        {/* Time Display */}
        <div className="absolute top-4 right-4 bg-card/80 backdrop-blur-sm rounded-lg p-3">
          <div className="flex items-center gap-2 text-sm">
            <Clock className="h-4 w-4 text-muted-foreground" />
            <span className="font-medium text-foreground">{selectedTime}</span>
          </div>
        </div>

        {/* Guest Count Display */}
        <div className="absolute top-4 left-4 bg-card/80 backdrop-blur-sm rounded-lg p-3">
          <div className="flex items-center gap-2 text-sm">
            <Users className="h-4 w-4 text-muted-foreground" />
            <span className="font-medium text-foreground">
              {numberOfGuests} Guests
            </span>
          </div>
        </div>
      </div>

      {/* Table Information */}
      {selectedTable && (
        <Card className="bg-[hsl(var(--chart-3))]/5 border-[hsl(var(--chart-3))]/20">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-semibold text-[hsl(var(--chart-3))]">
                  {selectedTable.name}
                </h4>
                <p className="text-sm text-[hsl(var(--chart-3))]">
                  {selectedTable.capacity}{" "}
                  {selectedTable.capacity === 1 ? "seat" : "seats"} available
                </p>
                <p className="text-xs text-[hsl(var(--chart-3))] mt-1">
                  Perfect for your party of {numberOfGuests}
                </p>
              </div>
              <Badge className="bg-[hsl(var(--chart-3))]/10 text-[hsl(var(--chart-3))]">
                Selected
              </Badge>
            </div>
          </CardContent>
        </Card>
      )}

      {/* No suitable tables message */}
      {getAvailableTables().length === 0 && tables.length > 0 && (
        <Card className="bg-[hsl(var(--chart-2))]/10 border-[hsl(var(--chart-2))]/30">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <XCircle className="h-5 w-5 text-[hsl(var(--chart-2))] mt-0.5" />
              <div>
                <h4 className="font-semibold text-[hsl(var(--chart-2))]">
                  No Suitable Tables Available
                </h4>
                <p className="text-sm text-foreground mt-1">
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
