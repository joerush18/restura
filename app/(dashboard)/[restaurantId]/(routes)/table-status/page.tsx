"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@restura/components/ui/button";
import {
  Card,
} from "@restura/components/ui/card";
import { Input } from "@restura/components/ui/input";
import { Label } from "@restura/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@restura/components/ui/dialog";
import {
  Table,
} from "@restura/components/ui/table";
import {
  Clock,
  Users,
  Plus,
  CheckCircle,
  Table as TableIcon,
} from "lucide-react";
import {
  showSuccessToast,
  showErrorToast,
} from "@restura/lib/utils/toast-utils";
import Heading from "@restura/components/custom/Heading";
import { Skeleton } from "@restura/components/ui/skeleton";

interface Table {
  id: string;
  name: string;
  capacity: number;
  positionX: number;
  positionY: number;
  isActive: boolean;
}

interface TableStatus {
  id: string;
  tableId: string;
  status: "AVAILABLE" | "OCCUPIED" | "RESERVED" | "CLEANING";
  customerName?: string;
  numberOfGuests?: number;
  startTime?: string;
  endTime?: string;
  notes?: string;
  updatedAt: Date;
}

const TableStatusPage = ({ params }: { params: { restaurantId: string } }) => {
  const [tables, setTables] = useState<Table[]>([]);
  const [tableStatuses, setTableStatuses] = useState<TableStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [selectedTable, setSelectedTable] = useState<Table | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [updateForm, setUpdateForm] = useState({
    status: "AVAILABLE" as "AVAILABLE" | "OCCUPIED" | "RESERVED" | "CLEANING",
    customerName: "",
    startTime: "",
  });
  const [addForm, setAddForm] = useState({
    name: "",
    capacity: 4,
  });

  // Fetch real data
  useEffect(() => {
    fetchTablesAndStatuses();
  }, [params.restaurantId]);

  const fetchTablesAndStatuses = async () => {
    try {
      setLoading(true);
      const [tablesResponse, statusesResponse] = await Promise.all([
        fetch(`/api/tables?businessId=${params.restaurantId}`),
        fetch(`/api/table-status?businessId=${params.restaurantId}`),
      ]);

      const tablesData = await tablesResponse.json();
      const statusesData = await statusesResponse.json();

      setTables(tablesData.tables || []);
      setTableStatuses(statusesData.statuses || []);
    } catch (error) {
      console.error("Error fetching data:", error);
      showErrorToast("Error", "Failed to fetch table statuses");
    } finally {
      setLoading(false);
    }
  };

  const getTableStatus = (tableId: string): TableStatus => {
    const status = tableStatuses.find((status) => status.tableId === tableId);
    return (
      status || {
        id: tableId,
        tableId: tableId,
        status: "AVAILABLE",
        customerName: "",
        numberOfGuests: 0,
        startTime: "",
        endTime: "",
        notes: "",
        updatedAt: new Date(),
      }
    );
  };

  const openUpdateModal = (table: Table) => {
    setSelectedTable(table);
    const currentStatus = getTableStatus(table.id);
    setUpdateForm({
      status: currentStatus.status,
      customerName: currentStatus.customerName || "",
      startTime: currentStatus.startTime || "",
    });
    setIsUpdateModalOpen(true);
  };

  const openAddModal = () => {
    setAddForm({ name: "", capacity: 4 });
    setIsAddModalOpen(true);
  };

  const handleUpdateStatus = async () => {
    if (!selectedTable) return;

    try {
      // Find the existing status for this table
      const existingStatus = tableStatuses.find(
        (status) => status.tableId === selectedTable.id
      );

      let response;

      if (existingStatus) {
        // Update existing status
        response = await fetch(`/api/table-status/${existingStatus.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status: updateForm.status,
            customerName: updateForm.customerName,
            startTime: updateForm.startTime,
            numberOfGuests: 0, // Default value
            endTime: "", // Default value
            notes: "", // Default value
          }),
        });
      } else {
        // Create new status
        response = await fetch("/api/table-status", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            tableId: selectedTable.id,
            businessId: params.restaurantId,
            status: updateForm.status,
            customerName: updateForm.customerName,
            startTime: updateForm.startTime,
            numberOfGuests: 0, // Default value
            endTime: "", // Default value
            notes: "", // Default value
          }),
        });
      }

      if (response.ok) {
        showSuccessToast("Success", "Table status updated successfully");
        setIsUpdateModalOpen(false);
        fetchTablesAndStatuses(); // Refresh data
      } else {
        const errorData = await response.text();
        console.error("Update failed:", errorData);
        throw new Error("Failed to update status");
      }
    } catch (error) {
      console.error("Update error:", error);
      showErrorToast("Error", "Failed to update table status");
    }
  };

  const handleAddTable = async () => {
    try {
      const response = await fetch("/api/tables", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...addForm,
          businessId: params.restaurantId,
        }),
      });

      if (response.ok) {
        showSuccessToast("Success", "Table added successfully");
        setIsAddModalOpen(false);
        fetchTablesAndStatuses(); // Refresh data
      } else {
        throw new Error("Failed to add table");
      }
    } catch {
      showErrorToast("Error", "Failed to add table");
    }
  };


  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Modern Header with Info */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
            <TableIcon className="h-4 w-4" />
            Table Management
          </div>
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">
            Restaurant Tables
          </h1>
          <p className="text-muted-foreground mt-2">
            Monitor and manage your restaurant table status in real-time. Update
            table availability, track customer occupancy, and manage
            reservations efficiently.
          </p>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="flex items-center gap-4 p-5 transition-shadow hover:shadow-elevated">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
            <TableIcon className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <p className="mb-1 text-sm font-medium text-muted-foreground">
              Total Tables
            </p>
            {loading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <p className="text-2xl font-bold leading-none tracking-tight tabular-nums text-foreground">
                {tables.length}
              </p>
            )}
            <p className="text-xs text-muted-foreground mt-1">
              Active tables
            </p>
          </div>
        </Card>

        <Card className="flex items-center gap-4 p-5 transition-shadow hover:shadow-elevated">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
            <CheckCircle className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <p className="mb-1 text-sm font-medium text-muted-foreground">
              Available Tables
            </p>
            {loading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <p className="text-2xl font-bold leading-none tracking-tight tabular-nums text-foreground">
                {
                  tableStatuses.filter(
                    (status) => status.status === "AVAILABLE"
                  ).length
                }
              </p>
            )}
            <p className="text-xs text-muted-foreground mt-1">
              Ready for customers
            </p>
          </div>
        </Card>

        <Card className="flex items-center gap-4 p-5 transition-shadow hover:shadow-elevated">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
            <Users className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <p className="mb-1 text-sm font-medium text-muted-foreground">
              Occupied Tables
            </p>
            {loading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <p className="text-2xl font-bold leading-none tracking-tight tabular-nums text-foreground">
                {
                  tableStatuses.filter((status) => status.status === "OCCUPIED")
                    .length
                }
              </p>
            )}
            <p className="text-xs text-muted-foreground mt-1">
              Currently serving
            </p>
          </div>
        </Card>

        <Card className="flex items-center gap-4 p-5 transition-shadow hover:shadow-elevated">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-chart-3/10 text-chart-3">
            <Clock className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <p className="mb-1 text-sm font-medium text-muted-foreground">
              Reserved Tables
            </p>
            {loading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <p className="text-2xl font-bold leading-none tracking-tight tabular-nums text-foreground">
                {
                  tableStatuses.filter((status) => status.status === "RESERVED")
                    .length
                }
              </p>
            )}
            <p className="text-xs text-muted-foreground mt-1">
              Booked for later
            </p>
          </div>
        </Card>
      </div>

      {/* Table Status Management */}
      <Card className="p-6 w-full">
        <div className="flex justify-between items-center mb-6">
          <Heading
            title="Table Status"
            subtitle="Monitor and manage your restaurant tables"
            className="mb-0"
          />
          <Button onClick={openAddModal}>
            <Plus className="h-4 w-4 mr-2" />
            Add Table
          </Button>
        </div>

        {/* Visual Table Layout with Plate and Fork Icons */}
        <div className="bg-muted rounded-xl p-8 border border-border">
          {loading ? (
            <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6">
              {Array.from({ length: 6 }).map((_, index) => (
                <div key={`table-skeleton-${index}`} className="space-y-3">
                  <Skeleton className="h-16 w-16 rounded-full mx-auto" />
                  <Skeleton className="h-6 w-6 mx-auto" />
                  <Skeleton className="h-4 w-20 mx-auto" />
                  <Skeleton className="h-4 w-16 mx-auto" />
                  <Skeleton className="h-4 w-24 mx-auto" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6">
              {tables.map((table) => {
                const status = getTableStatus(table.id);
                const isOccupied = status.status === "OCCUPIED";
                const isReserved = status.status === "RESERVED";
                const isCleaning = status.status === "CLEANING";

                const getTableColor = () => {
                  if (isOccupied)
                    return "text-destructive border-destructive/20 bg-destructive/5";
                  if (isReserved)
                    return "text-chart-3 border-chart-3/20 bg-chart-3/5";
                  if (isCleaning)
                    return "text-chart-2 border-chart-2/20 bg-chart-2/5";
                  return "text-primary border-primary/20 bg-primary/5";
                };

                return (
                  <div
                    key={table.id}
                    onClick={() => openUpdateModal(table)}
                    className={`group cursor-pointer transition-all duration-300 hover:scale-105 hover:shadow-elevated ${getTableColor()}`}
                    title={`${table.name} (${table.capacity} seats) - ${status.status}`}
                  >
                    {/* Modern Table Card */}
                    <div className="relative overflow-hidden rounded-xl border border-border p-4 hover:shadow-soft transition-shadow duration-300 bg-card/80 backdrop-blur-sm w-48">
                      {/* Decorative Corner */}
                      <div className="absolute top-0 right-0 w-8 h-8 bg-gradient-to-bl from-transparent to-current opacity-10 rounded-bl-2xl"></div>

                      {/* Modern Plate Icon */}
                      <div className="flex justify-center mb-3">
                        <div className="relative">
                          {/* Plate Shadow */}
                          <div className="absolute inset-0 bg-muted rounded-full blur-sm transform scale-110"></div>
                          {/* Plate */}
                          <div className="relative w-16 h-16 rounded-full flex items-center justify-center bg-card shadow-soft">
                            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-transparent to-current opacity-20"></div>
                            {/* Plate Rim */}
                            <div className="absolute inset-0 rounded-full bg-gradient-to-br from-transparent to-current opacity-10"></div>
                          </div>
                        </div>
                      </div>

                      {/* Modern Fork Icon */}
                      <div className="flex justify-center mb-3">
                        <div className="relative w-6 h-6 flex items-center justify-center">
                          {/* Fork Handle */}
                          <div className="w-1 h-4 bg-current rounded-full"></div>
                          {/* Fork Tines */}
                          <div className="absolute top-0 left-1/2 transform -translate-x-1/2 flex gap-0.5">
                            <div className="w-0.5 h-3 bg-current rounded-full"></div>
                            <div className="w-0.5 h-2.5 bg-current rounded-full"></div>
                            <div className="w-0.5 h-2 bg-current rounded-full"></div>
                          </div>
                        </div>
                      </div>

                      {/* Table Details */}
                      <div className="text-center space-y-2">
                        <div className="text-sm font-semibold text-foreground">
                          {table.name}
                        </div>
                        <div className="text-xs text-muted-foreground bg-muted px-2 py-1 rounded-full">
                          {table.capacity} seats
                        </div>
                        <div
                          className={`text-xs font-bold px-3 py-1 rounded-full ${
                            isOccupied
                              ? "bg-destructive/10 text-destructive"
                              : isReserved
                              ? "bg-chart-3/10 text-chart-3"
                              : isCleaning
                              ? "bg-chart-2/10 text-chart-2"
                              : "bg-primary/10 text-primary"
                          }`}
                        >
                          {status.status}
                        </div>
                        {status.customerName && (
                          <div className="text-xs bg-card/70 px-2 py-1 rounded-lg">
                            👤 {status.customerName}
                          </div>
                        )}
                        {status.startTime && (
                          <div className="text-xs text-muted-foreground bg-muted px-2 py-1 rounded-lg">
                            🕒 {status.startTime}
                          </div>
                        )}
                      </div>

                      {/* Status Indicator */}
                      <div
                        className={`absolute top-2 left-2 w-3 h-3 rounded-full shadow-soft ${
                          isOccupied
                            ? "bg-destructive animate-pulse"
                            : isReserved
                            ? "bg-chart-3"
                            : isCleaning
                            ? "bg-chart-2"
                            : "bg-primary"
                        }`}
                      ></div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Simple Legend */}
          <div className="mt-6 flex justify-center">
            <div className="flex items-center gap-4 text-xs">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-primary rounded-full"></div>
                <span className="text-muted-foreground">Available</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-destructive rounded-full animate-pulse"></div>
                <span className="text-muted-foreground">Occupied</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-chart-3 rounded-full"></div>
                <span className="text-muted-foreground">Reserved</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-chart-2 rounded-full"></div>
                <span className="text-muted-foreground">Cleaning</span>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Update Table Status Modal */}
      <Dialog open={isUpdateModalOpen} onOpenChange={setIsUpdateModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Update Table Status</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Table</Label>
              <div className="text-sm text-muted-foreground mt-1">
                {selectedTable?.name} ({selectedTable?.capacity} seats)
              </div>
            </div>
            <div>
              <Label>Status</Label>
              <div className="grid grid-cols-2 gap-2 mt-2">
                {["AVAILABLE", "OCCUPIED", "RESERVED", "CLEANING"].map(
                  (status) => (
                    <Button
                      key={status}
                      variant={
                        updateForm.status === status ? "default" : "outline"
                      }
                      className="justify-start"
                      onClick={() =>
                        setUpdateForm((prev) => ({
                          ...prev,
                          status: status as any,
                        }))
                      }
                    >
                      {status}
                    </Button>
                  )
                )}
              </div>
            </div>
            {updateForm.status !== "AVAILABLE" && (
              <>
                <div>
                  <Label htmlFor="customerName">Customer Name</Label>
                  <Input
                    id="customerName"
                    value={updateForm.customerName}
                    onChange={(e) =>
                      setUpdateForm((prev) => ({
                        ...prev,
                        customerName: e.target.value,
                      }))
                    }
                    placeholder="Enter customer name"
                  />
                </div>
                <div>
                  <Label htmlFor="startTime">Start Time</Label>
                  <Input
                    id="startTime"
                    type="time"
                    value={updateForm.startTime}
                    onChange={(e) =>
                      setUpdateForm((prev) => ({
                        ...prev,
                        startTime: e.target.value,
                      }))
                    }
                  />
                </div>
              </>
            )}
            <div className="flex gap-2 pt-4">
              <Button
                onClick={() => setIsUpdateModalOpen(false)}
                variant="outline"
              >
                Cancel
              </Button>
              <Button onClick={handleUpdateStatus}>Update Status</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Add Table Modal */}
      <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add New Table</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="tableName">Table Name</Label>
              <Input
                id="tableName"
                value={addForm.name}
                onChange={(e) =>
                  setAddForm((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="e.g., Table 7"
              />
            </div>
            <div>
              <Label htmlFor="capacity">Capacity</Label>
              <Input
                id="capacity"
                type="number"
                value={addForm.capacity}
                onChange={(e) =>
                  setAddForm((prev) => ({
                    ...prev,
                    capacity: parseInt(e.target.value) || 4,
                  }))
                }
                placeholder="4"
                min="1"
                max="12"
              />
            </div>
            <div className="flex gap-2">
              <Button
                onClick={() => setIsAddModalOpen(false)}
                variant="outline"
              >
                Cancel
              </Button>
              <Button onClick={handleAddTable} disabled={!addForm.name}>
                Add Table
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TableStatusPage;
