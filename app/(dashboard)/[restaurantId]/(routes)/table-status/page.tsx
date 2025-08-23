"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@restura/components/ui/button";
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
  DialogTrigger,
} from "@restura/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@restura/components/ui/table";
import {
  Calendar,
  Clock,
  Users,
  Plus,
  Settings,
  CheckCircle,
  XCircle,
  Eye,
  MapPin,
  TrendingUp,
  Activity,
  BarChart3,
  Receipt,
  UserCheck,
  Filter,
  Search,
  Bell,
  Utensils,
  Table as TableIcon,
} from "lucide-react";
import { useToast } from "@restura/components/ui/use-toast";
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
  const { toast } = useToast();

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
    } catch (error) {
      showErrorToast("Error", "Failed to add table");
    }
  };

  // Calculate real statistics
  const availableTables = tableStatuses.filter(
    (status) => status.status === "AVAILABLE"
  ).length;
  const occupiedTables = tableStatuses.filter(
    (status) => status.status === "OCCUPIED"
  ).length;
  const reservedTables = tableStatuses.filter(
    (status) => status.status === "RESERVED"
  ).length;
  const cleaningTables = tableStatuses.filter(
    (status) => status.status === "CLEANING"
  ).length;
  const totalTables = tables.length;
  const occupancyRate =
    totalTables > 0 ? Math.round((occupiedTables / totalTables) * 100) : 0;

  // Calculate revenue from occupied tables (mock calculation)
  const averageRevenuePerTable = 45; // Mock average revenue per occupied table
  const estimatedRevenue = occupiedTables * averageRevenuePerTable;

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
          <div className="inline-flex items-center gap-2 bg-gradient-to-r from-green-500 to-emerald-500 text-white px-4 py-2 rounded-full text-sm font-medium">
            <TableIcon className="h-4 w-4" />
            Table Management
          </div>
        </div>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Restaurant Tables
          </h1>
          <p className="text-gray-600 mt-2">
            Monitor and manage your restaurant table status in real-time. Update
            table availability, track customer occupancy, and manage
            reservations efficiently.
          </p>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="flex items-center gap-4 p-6 bg-gradient-to-br from-green-50 to-emerald-50 border-0 shadow-md hover:shadow-lg transition-all duration-200">
          <div className="flex items-center justify-center h-12 w-12 rounded-xl bg-gradient-to-br from-green-400 to-emerald-500 shadow-md">
            <TableIcon className="h-6 w-6 text-white" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-green-700 mb-1">
              Total Tables
            </p>
            {loading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <p className="text-2xl font-bold text-green-900 leading-none">
                {tables.length}
              </p>
            )}
            <p className="text-xs text-green-600 mt-1">Active tables</p>
          </div>
        </Card>

        <Card className="flex items-center gap-4 p-6 bg-gradient-to-br from-blue-50 to-indigo-50 border-0 shadow-md hover:shadow-lg transition-all duration-200">
          <div className="flex items-center justify-center h-12 w-12 rounded-xl bg-gradient-to-br from-blue-400 to-indigo-500 shadow-md">
            <CheckCircle className="h-6 w-6 text-white" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-blue-700 mb-1">
              Available Tables
            </p>
            {loading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <p className="text-2xl font-bold text-blue-900 leading-none">
                {
                  tableStatuses.filter(
                    (status) => status.status === "AVAILABLE"
                  ).length
                }
              </p>
            )}
            <p className="text-xs text-blue-600 mt-1">Ready for customers</p>
          </div>
        </Card>

        <Card className="flex items-center gap-4 p-6 bg-gradient-to-br from-orange-50 to-red-50 border-0 shadow-md hover:shadow-lg transition-all duration-200">
          <div className="flex items-center justify-center h-12 w-12 rounded-xl bg-gradient-to-br from-orange-400 to-red-400 shadow-md">
            <Users className="h-6 w-6 text-white" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-orange-700 mb-1">
              Occupied Tables
            </p>
            {loading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <p className="text-2xl font-bold text-orange-900 leading-none">
                {
                  tableStatuses.filter((status) => status.status === "OCCUPIED")
                    .length
                }
              </p>
            )}
            <p className="text-xs text-orange-600 mt-1">Currently serving</p>
          </div>
        </Card>

        <Card className="flex items-center gap-4 p-6 bg-gradient-to-br from-purple-50 to-violet-50 border-0 shadow-md hover:shadow-lg transition-all duration-200">
          <div className="flex items-center justify-center h-12 w-12 rounded-xl bg-gradient-to-br from-purple-400 to-violet-500 shadow-md">
            <Clock className="h-6 w-6 text-white" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-purple-700 mb-1">
              Reserved Tables
            </p>
            {loading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <p className="text-2xl font-bold text-purple-900 leading-none">
                {
                  tableStatuses.filter((status) => status.status === "RESERVED")
                    .length
                }
              </p>
            )}
            <p className="text-xs text-purple-600 mt-1">Booked for later</p>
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
          <Button
            onClick={openAddModal}
            className="bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Table
          </Button>
        </div>

        {/* Visual Table Layout with Plate and Fork Icons */}
        <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl p-8 border border-gray-200">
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
                const isAvailable = status.status === "AVAILABLE";

                const getTableColor = () => {
                  if (isOccupied)
                    return "text-red-600 border-red-200 bg-gradient-to-br from-red-50 to-red-100 shadow-red-100";
                  if (isReserved)
                    return "text-blue-600 border-blue-200 bg-gradient-to-br from-blue-50 to-blue-100 shadow-blue-100";
                  if (isCleaning)
                    return "text-amber-600 border-amber-200 bg-gradient-to-br from-amber-50 to-amber-100 shadow-amber-100";
                  return "text-emerald-600 border-emerald-200 bg-gradient-to-br from-emerald-50 to-emerald-100 shadow-emerald-100";
                };

                return (
                  <div
                    key={table.id}
                    onClick={() => openUpdateModal(table)}
                    className={`group cursor-pointer transition-all duration-300 hover:scale-110 hover:shadow-xl ${getTableColor()}`}
                    title={`${table.name} (${table.capacity} seats) - ${status.status}`}
                  >
                    {/* Modern Table Card */}
                    <div className="relative overflow-hidden rounded-2xl border-0 p-4 hover:shadow-lg transition-all duration-300 bg-white/80 backdrop-blur-sm w-48">
                      {/* Decorative Corner */}
                      <div className="absolute top-0 right-0 w-8 h-8 bg-gradient-to-bl from-transparent to-current opacity-10 rounded-bl-2xl"></div>

                      {/* Modern Plate Icon */}
                      <div className="flex justify-center mb-3">
                        <div className="relative">
                          {/* Plate Shadow */}
                          <div className="absolute inset-0 bg-gray-300 rounded-full blur-sm transform scale-110"></div>
                          {/* Plate */}
                          <div className="relative w-16 h-16 rounded-full border-0 flex items-center justify-center bg-gradient-to-br from-white to-gray-50 shadow-lg">
                            <div className="w-12 h-12 rounded-full border-0 bg-gradient-to-br from-transparent to-current opacity-20"></div>
                            {/* Plate Rim */}
                            <div className="absolute inset-0 rounded-full border-0 bg-gradient-to-br from-transparent to-current opacity-10"></div>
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
                        <div className="text-sm font-semibold text-gray-800">
                          {table.name}
                        </div>
                        <div className="text-xs text-gray-600 bg-gray-100 px-2 py-1 rounded-full">
                          {table.capacity} seats
                        </div>
                        <div
                          className={`text-xs font-bold px-3 py-1 rounded-full ${
                            isOccupied
                              ? "bg-red-100 text-red-700"
                              : isReserved
                              ? "bg-blue-100 text-blue-700"
                              : isCleaning
                              ? "bg-amber-100 text-amber-700"
                              : "bg-emerald-100 text-emerald-700"
                          }`}
                        >
                          {status.status}
                        </div>
                        {status.customerName && (
                          <div className="text-xs bg-white/70 px-2 py-1 rounded-lg border-0">
                            👤 {status.customerName}
                          </div>
                        )}
                        {status.startTime && (
                          <div className="text-xs text-gray-500 bg-gray-50 px-2 py-1 rounded-lg">
                            🕒 {status.startTime}
                          </div>
                        )}
                      </div>

                      {/* Status Indicator */}
                      <div
                        className={`absolute top-2 left-2 w-3 h-3 rounded-full border-0 shadow-sm ${
                          isOccupied
                            ? "bg-red-500 animate-pulse"
                            : isReserved
                            ? "bg-blue-500"
                            : isCleaning
                            ? "bg-amber-500"
                            : "bg-emerald-500"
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
                <div className="w-3 h-3 bg-emerald-500 rounded-full"></div>
                <span className="text-gray-700">Available</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
                <span className="text-gray-700">Occupied</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                <span className="text-gray-700">Reserved</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-amber-500 rounded-full"></div>
                <span className="text-gray-700">Cleaning</span>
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
              <div className="text-sm text-gray-600 mt-1">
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
