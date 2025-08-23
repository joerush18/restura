"use client";

import React, { useState, useEffect } from "react";
import {
  ColumnDef,
  ColumnFiltersState,
  SortingState,
  VisibilityState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@restura/components/ui/card";
import { Badge } from "@restura/components/ui/badge";
import { Button } from "@restura/components/ui/button";
import { Input } from "@restura/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@restura/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@restura/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@restura/components/ui/select";
import {
  Calendar,
  Clock,
  Users,
  CheckCircle,
  XCircle,
  Eye,
  TrendingUp,
  Activity,
  BarChart3,
  Receipt,
  Filter,
  Search,
  ArrowUpDown,
  MoreHorizontal,
  ChevronDown,
  Bell,
  AlertCircle,
  Phone,
  Mail,
  MessageSquare,
  X,
} from "lucide-react";
import { useToast } from "@restura/components/ui/use-toast";
import { Label } from "@restura/components/ui/label";
import {
  showBookingNotification,
  showSuccessToast,
  showErrorToast,
} from "@restura/lib/utils/toast-utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@restura/components/ui/dialog";
import { Skeleton } from "@restura/components/ui/skeleton";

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
  createdAt: string;
  updatedAt: string;
}

interface BookingTableProps {
  businessId: string;
}

const BookingTable = ({ businessId }: BookingTableProps) => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [rowSelection, setRowSelection] = useState({});
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [dateFilter, setDateFilter] = useState<string>("all");
  const [searchValue, setSearchValue] = useState("");
  const [lastBookingId, setLastBookingId] = useState<string | null>(null);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [showBookingDetails, setShowBookingDetails] = useState(false);
  const { toast } = useToast();

  // Real-time polling for new bookings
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

            // Show toast notification only
            showBookingNotification(
              newBooking.startTime,
              newBooking.numberOfGuests
            );

            // Show additional toast with booking details
            toast({
              title: `New Booking #${newBooking.bookingNumber}`,
              description: `Booking from ${newBooking.customerName} for ${newBooking.numberOfGuests} guests at ${newBooking.startTime}`,
              duration: 6000,
            });
          }
          setLastBookingId(fetchedBookings[0].id);
        }

        setBookings(fetchedBookings);
        setLoading(false);
      } catch (error) {
        console.error("Error fetching bookings:", error);
        setLoading(false);
      }
    };

    const interval: NodeJS.Timeout = setInterval(fetchBookings, 5000); // Poll every 5 seconds
    fetchBookings();
    return () => clearInterval(interval);
  }, [businessId, lastBookingId, toast]);

  const handleBookingClick = (booking: Booking) => {
    setSelectedBooking(booking);
    setShowBookingDetails(true);
  };

  const handleCloseModal = () => {
    setShowBookingDetails(false);
    setSelectedBooking(null);
  };

  const handleUpdateBookingStatus = async (
    bookingId: string,
    newStatus: "PENDING" | "CONFIRMED" | "CANCELLED" | "COMPLETED" | "NO_SHOW"
  ) => {
    try {
      const response = await fetch(`/api/bookings/${bookingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      if (response.ok) {
        // Update the booking in the local state
        setBookings((prev) =>
          prev.map((booking) =>
            booking.id === bookingId
              ? { ...booking, status: newStatus }
              : booking
          )
        );

        // Update the selected booking if it's the same one
        if (selectedBooking && selectedBooking.id === bookingId) {
          setSelectedBooking({ ...selectedBooking, status: newStatus });
        }

        showSuccessToast(
          "Status Updated",
          `Booking status updated to ${newStatus.toLowerCase()}`
        );

        // Close the modal after successful update
        handleCloseModal();
      } else {
        throw new Error("Failed to update booking status");
      }
    } catch (error) {
      showErrorToast("Error", "Failed to update booking status");
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "CONFIRMED":
        return "bg-green-100 text-green-800";
      case "PENDING":
        return "bg-yellow-100 text-yellow-800";
      case "CANCELLED":
        return "bg-red-100 text-red-800";
      case "COMPLETED":
        return "bg-blue-100 text-blue-800";
      case "NO_SHOW":
        return "bg-gray-100 text-gray-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  // Filtering logic
  const filteredBookings = React.useMemo(() => {
    let filtered = [...bookings];
    if (searchValue) {
      filtered = filtered.filter(
        (booking) =>
          booking.customerName
            .toLowerCase()
            .includes(searchValue.toLowerCase()) ||
          booking.customerEmail
            .toLowerCase()
            .includes(searchValue.toLowerCase()) ||
          booking.bookingNumber
            .toLowerCase()
            .includes(searchValue.toLowerCase())
      );
    }
    if (statusFilter !== "all") {
      filtered = filtered.filter((booking) => booking.status === statusFilter);
    }
    if (dateFilter !== "all") {
      const today = new Date();
      if (dateFilter === "today") {
        filtered = filtered.filter((booking) => {
          const d = new Date(booking.bookingDate);
          return d.toDateString() === today.toDateString();
        });
      } else if (dateFilter === "yesterday") {
        const yesterday = new Date(today);
        yesterday.setDate(today.getDate() - 1);
        filtered = filtered.filter((booking) => {
          const d = new Date(booking.bookingDate);
          return d.toDateString() === yesterday.toDateString();
        });
      } else if (dateFilter === "week") {
        const weekAgo = new Date(today);
        weekAgo.setDate(today.getDate() - 7);
        filtered = filtered.filter((booking) => {
          const d = new Date(booking.bookingDate);
          return d >= weekAgo && d <= today;
        });
      }
    }
    return filtered;
  }, [bookings, searchValue, statusFilter, dateFilter]);

  const columns: ColumnDef<Booking>[] = [
    {
      accessorKey: "bookingNumber",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-auto p-0 font-semibold"
          >
            Booking #
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        );
      },
      cell: ({ row }) => (
        <div className="font-mono text-sm text-gray-600">
          #{row.getValue("bookingNumber")}
        </div>
      ),
    },
    {
      accessorKey: "customerName",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-auto p-0 font-semibold"
          >
            Customer
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        );
      },
      cell: ({ row }) => (
        <div className="space-y-1">
          <div className="font-medium">{row.getValue("customerName")}</div>
          <div className="text-sm text-gray-500">
            {row.original.customerEmail}
          </div>
        </div>
      ),
    },
    {
      accessorKey: "numberOfGuests",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-auto p-0 font-semibold"
          >
            Guests
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        );
      },
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-gray-500" />
          <span className="font-medium">{row.getValue("numberOfGuests")}</span>
        </div>
      ),
    },
    {
      accessorKey: "bookingDate",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-auto p-0 font-semibold"
          >
            Date
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        );
      },
      cell: ({ row }) => {
        const date = new Date(row.getValue("bookingDate"));
        return (
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-gray-500" />
            <span>{date.toLocaleDateString()}</span>
          </div>
        );
      },
    },
    {
      accessorKey: "startTime",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-auto p-0 font-semibold"
          >
            Time
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        );
      },
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-gray-500" />
          <span>{row.getValue("startTime")}</span>
        </div>
      ),
    },
    {
      accessorKey: "status",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-auto p-0 font-semibold"
          >
            Status
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        );
      },
      cell: ({ row }) => {
        const status = row.getValue("status") as string;
        return <Badge className={getStatusColor(status)}>{status}</Badge>;
      },
    },
    {
      accessorKey: "createdAt",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-auto p-0 font-semibold"
          >
            Created At
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        );
      },
      cell: ({ row }) => {
        const date = new Date(row.getValue("createdAt"));
        return (
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-gray-500" />
              <span className="text-sm font-medium">
                {date.toLocaleDateString()}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="h-3 w-3 text-gray-400" />
              <span className="text-xs text-gray-500">
                {date.toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            </div>
          </div>
        );
      },
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => {
        const booking = row.original;
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 p-0">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuCheckboxItem
                onClick={() =>
                  handleUpdateBookingStatus(booking.id, "CONFIRMED")
                }
                disabled={booking.status === "CONFIRMED"}
              >
                <CheckCircle className="mr-2 h-4 w-4" />
                Confirm
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                onClick={() =>
                  handleUpdateBookingStatus(booking.id, "CANCELLED")
                }
                disabled={booking.status === "CANCELLED"}
              >
                <XCircle className="mr-2 h-4 w-4" />
                Cancel
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                onClick={() =>
                  handleUpdateBookingStatus(booking.id, "COMPLETED")
                }
                disabled={booking.status === "COMPLETED"}
              >
                <CheckCircle className="mr-2 h-4 w-4" />
                Complete
              </DropdownMenuCheckboxItem>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

  const table = useReactTable({
    data: filteredBookings,
    columns,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    state: {
      sorting,
      columnFilters,
      columnVisibility,
      rowSelection,
    },
  });

  const getTotalBookings = () => filteredBookings.length;
  const getConfirmedBookings = () =>
    filteredBookings.filter((booking) => booking.status === "CONFIRMED").length;
  const getPendingBookings = () =>
    filteredBookings.filter((booking) => booking.status === "PENDING").length;
  const getCancelledBookings = () =>
    filteredBookings.filter((booking) => booking.status === "CANCELLED").length;

  // Calculate real-time statistics
  const todayBookings = filteredBookings.filter((booking) => {
    const bookingDate = new Date(booking.bookingDate);
    const today = new Date();
    return bookingDate.toDateString() === today.toDateString();
  });

  const confirmedBookings = filteredBookings.filter(
    (booking) => booking.status === "CONFIRMED"
  );

  const pendingBookings = filteredBookings.filter(
    (booking) => booking.status === "PENDING"
  );

  // Calculate completion rate
  const completionRate =
    filteredBookings.length > 0
      ? Math.round((confirmedBookings.length / filteredBookings.length) * 100)
      : 0;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg">Loading bookings...</div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Bookings
          </CardTitle>
        </CardHeader>
        <CardContent>
          {/* Search and Filter Controls */}
          <div className="flex flex-col sm:flex-row gap-4 mb-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search bookings..."
                  value={searchValue}
                  onChange={(e) => setSearchValue(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="PENDING">Pending</SelectItem>
                  <SelectItem value="CONFIRMED">Confirmed</SelectItem>
                  <SelectItem value="CANCELLED">Cancelled</SelectItem>
                  <SelectItem value="COMPLETED">Completed</SelectItem>
                  <SelectItem value="NO_SHOW">No Show</SelectItem>
                </SelectContent>
              </Select>
              <Select value={dateFilter} onValueChange={setDateFilter}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Filter by date" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Dates</SelectItem>
                  <SelectItem value="today">Today</SelectItem>
                  <SelectItem value="tomorrow">Tomorrow</SelectItem>
                  <SelectItem value="this-week">This Week</SelectItem>
                  <SelectItem value="next-week">Next Week</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Table */}
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                {table.getHeaderGroups().map((headerGroup) => (
                  <TableRow key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <TableHead key={header.id}>
                        {header.isPlaceholder
                          ? null
                          : flexRender(
                              header.column.columnDef.header,
                              header.getContext()
                            )}
                      </TableHead>
                    ))}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {loading ? (
                  // Skeleton loading rows
                  Array.from({ length: 5 }).map((_, index) => (
                    <TableRow key={`booking-skeleton-${index}`}>
                      <TableCell>
                        <Skeleton className="h-4 w-20" />
                      </TableCell>
                      <TableCell>
                        <Skeleton className="h-4 w-24" />
                      </TableCell>
                      <TableCell>
                        <Skeleton className="h-4 w-32" />
                      </TableCell>
                      <TableCell>
                        <Skeleton className="h-4 w-16" />
                      </TableCell>
                      <TableCell>
                        <Skeleton className="h-4 w-20" />
                      </TableCell>
                      <TableCell>
                        <Skeleton className="h-4 w-16" />
                      </TableCell>
                      <TableCell>
                        <Skeleton className="h-4 w-20" />
                      </TableCell>
                      <TableCell>
                        <Skeleton className="h-4 w-16" />
                      </TableCell>
                    </TableRow>
                  ))
                ) : table.getRowModel().rows?.length ? (
                  table.getRowModel().rows.map((row) => (
                    <TableRow
                      key={row.id}
                      data-state={row.getIsSelected() && "selected"}
                      className="cursor-pointer hover:bg-gray-50 transition-colors"
                      onClick={() => handleBookingClick(row.original)}
                    >
                      {row.getVisibleCells().map((cell) => (
                        <TableCell key={cell.id}>
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext()
                          )}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell
                      colSpan={columns.length}
                      className="h-24 text-center"
                    >
                      No bookings found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-end space-x-2 py-4">
            <div className="flex-1 text-sm text-muted-foreground">
              {table.getFilteredSelectedRowModel().rows.length} of{" "}
              {table.getFilteredRowModel().rows.length} row(s) selected.
            </div>
            <div className="space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
              >
                Next
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Booking Details Modal */}
      <Dialog open={showBookingDetails} onOpenChange={handleCloseModal}>
        <DialogContent className="max-w-2xl">
          <DialogHeader className="flex items-center justify-between">
            <DialogTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-blue-600" />
              Booking Details
            </DialogTitle>
            <Button
              variant="ghost"
              className="h-8 w-8 p-0"
              onClick={handleCloseModal}
            >
              <X className="h-4 w-4 text-gray-500" />
            </Button>
          </DialogHeader>

          {selectedBooking && (
            <div className="space-y-6">
              {/* Booking Header */}
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">
                      Booking #{selectedBooking.bookingNumber}
                    </h3>
                    <p className="text-sm text-gray-600">
                      Created on{" "}
                      {new Date(selectedBooking.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <Badge
                    variant={
                      selectedBooking.status === "CONFIRMED"
                        ? "default"
                        : selectedBooking.status === "PENDING"
                        ? "secondary"
                        : "destructive"
                    }
                    className="text-xs"
                  >
                    {selectedBooking.status}
                  </Badge>
                </div>
              </div>

              {/* Customer Information */}
              <div className="space-y-4">
                <h4 className="font-semibold text-gray-900 flex items-center gap-2">
                  <Users className="h-4 w-4 text-blue-600" />
                  Customer Information
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-gray-700">
                      Name
                    </Label>
                    <p className="text-sm text-gray-900">
                      {selectedBooking.customerName}
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-gray-700">
                      Email
                    </Label>
                    <p className="text-sm text-gray-900 flex items-center gap-2">
                      <Mail className="h-4 w-4 text-gray-500" />
                      {selectedBooking.customerEmail}
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-gray-700">
                      Phone
                    </Label>
                    <p className="text-sm text-gray-900 flex items-center gap-2">
                      <Phone className="h-4 w-4 text-gray-500" />
                      {selectedBooking.customerPhone}
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-gray-700">
                      Guests
                    </Label>
                    <p className="text-sm text-gray-900 flex items-center gap-2">
                      <Users className="h-4 w-4 text-gray-500" />
                      {selectedBooking.numberOfGuests}{" "}
                      {selectedBooking.numberOfGuests === 1
                        ? "Guest"
                        : "Guests"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Booking Details */}
              <div className="space-y-4">
                <h4 className="font-semibold text-gray-900 flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-green-600" />
                  Booking Details
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-gray-700">
                      Date
                    </Label>
                    <p className="text-sm text-gray-900">
                      {new Date(
                        selectedBooking.bookingDate
                      ).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-gray-700">
                      Arrival Time
                    </Label>
                    <p className="text-sm text-gray-900 flex items-center gap-2">
                      <Clock className="h-4 w-4 text-gray-500" />
                      {selectedBooking.startTime}
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-gray-700">
                      End Time
                    </Label>
                    <p className="text-sm text-gray-900 flex items-center gap-2">
                      <Clock className="h-4 w-4 text-gray-500" />
                      {selectedBooking.endTime}
                    </p>
                  </div>
                </div>
              </div>

              {/* Special Requests */}
              {selectedBooking.specialRequests && (
                <div className="space-y-4">
                  <h4 className="font-semibold text-gray-900 flex items-center gap-2">
                    <MessageSquare className="h-4 w-4 text-purple-600" />
                    Special Requests
                  </h4>
                  <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                    <p className="text-sm text-gray-700">
                      {selectedBooking.specialRequests}
                    </p>
                  </div>
                </div>
              )}

              {/* Timestamps */}
              <div className="space-y-4">
                <h4 className="font-semibold text-gray-900 flex items-center gap-2">
                  <Activity className="h-4 w-4 text-gray-600" />
                  Timestamps
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div className="space-y-1">
                    <Label className="text-xs font-medium text-gray-500">
                      Created
                    </Label>
                    <p className="text-gray-700">
                      {new Date(selectedBooking.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs font-medium text-gray-500">
                      Last Updated
                    </Label>
                    <p className="text-gray-700">
                      {new Date(selectedBooking.updatedAt).toLocaleString()}
                    </p>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-4 border-t">
                <Button
                  onClick={() =>
                    handleUpdateBookingStatus(selectedBooking.id, "CONFIRMED")
                  }
                  disabled={selectedBooking.status === "CONFIRMED"}
                  className="flex-1"
                >
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Confirm Booking
                </Button>
                <Button
                  onClick={() =>
                    handleUpdateBookingStatus(selectedBooking.id, "CANCELLED")
                  }
                  disabled={selectedBooking.status === "CANCELLED"}
                  variant="destructive"
                  className="flex-1"
                >
                  <XCircle className="h-4 w-4 mr-2" />
                  Cancel Booking
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default BookingTable;
