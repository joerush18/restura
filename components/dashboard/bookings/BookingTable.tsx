"use client";

import React, { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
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
  Search,
  ArrowUpDown,
  MoreHorizontal,
  Phone,
  Mail,
  MessageSquare,
} from "lucide-react";
import {
  showSuccessToast,
  showErrorToast,
} from "@restura/lib/utils/toast-utils";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@restura/components/ui/dialog";
import { Skeleton } from "@restura/components/ui/skeleton";
import { cn } from "@restura/lib/utils";
import { nextSteps, whenLabel } from "@restura/lib/bookings/card";
import { clock } from "@restura/components/dashboard/floor/shared";

export interface Booking {
  id: string;
  bookingNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  numberOfGuests: number;
  bookingDate: string;
  startTime: string;
  endTime: string;
  status: "PENDING" | "CONFIRMED" | "SEATED" | "CANCELLED" | "COMPLETED" | "NO_SHOW";
  specialRequests?: string;
  table?: { name: string } | null;
  createdAt: string;
  updatedAt: string;
}

const STATUS_WORD: Record<Booking["status"], string> = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  SEATED: "Seated",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  NO_SHOW: "No-show",
};
const HEADLINE: Record<Booking["status"], string> = {
  PENDING: "New request · needs your OK",
  CONFIRMED: "Reservation confirmed",
  SEATED: "At the table now",
  COMPLETED: "Visit finished",
  CANCELLED: "Cancelled",
  NO_SHOW: "Didn't show up",
};
const STAMP: Record<Booking["status"], string> = {
  PENDING: "border-warning text-warning",
  CONFIRMED: "border-success text-success",
  SEATED: "border-primary text-primary",
  COMPLETED: "border-muted-foreground text-muted-foreground",
  CANCELLED: "border-destructive text-destructive",
  NO_SHOW: "border-destructive text-destructive",
};
const CLOSED: Booking["status"][] = ["CANCELLED", "NO_SHOW", "COMPLETED"];

interface BookingTableProps {
  /** Loaded by the bookings page (refreshed by the dashboard live feed). */
  bookings: Booking[];
  loading: boolean;
  onBookingUpdated: (id: string, status: Booking["status"]) => void;
}

const BookingTable = ({ bookings, loading, onBookingUpdated }: BookingTableProps) => {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [rowSelection, setRowSelection] = useState({});
  const [statusFilter, setStatusFilter] = useState<string>("all");
  // Default to today: who is coming in today.
  const [dateFilter, setDateFilter] = useState<string>("today");

  const [searchValue, setSearchValue] = useState("");

  // ?q= from the dashboard search: show matches from any date.
  const q = useSearchParams().get("q");
  useEffect(() => {
    if (!q) return;
    setSearchValue(q);
    setDateFilter("all");
  }, [q]);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [showBookingDetails, setShowBookingDetails] = useState(false);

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
    newStatus: "PENDING" | "CONFIRMED" | "SEATED" | "CANCELLED" | "COMPLETED" | "NO_SHOW"
  ) => {
    try {
      const response = await fetch(`/api/bookings/${bookingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      if (response.ok) {
        // Update the booking in the local state
        onBookingUpdated(bookingId, newStatus);

        // Update the selected booking if it's the same one
        if (selectedBooking && selectedBooking.id === bookingId) {
          setSelectedBooking({ ...selectedBooking, status: newStatus });
        }

        showSuccessToast("Booking updated", `Marked as ${STATUS_WORD[newStatus].toLowerCase()}.`);

        // Close the modal after successful update
        handleCloseModal();
      } else {
        throw new Error("Failed to update booking status");
      }
    } catch {
      showErrorToast("Error", "Failed to update booking status");
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "CONFIRMED":
        return "border-transparent bg-info/10 text-info";
      case "PENDING":
        return "border-transparent bg-warning/10 text-warning";
      case "SEATED":
        return "border-transparent bg-primary/10 text-primary";
      case "CANCELLED":
        return "border-transparent bg-destructive/10 text-destructive";
      case "COMPLETED":
        return "border-transparent bg-success/10 text-success";
      case "NO_SHOW":
        return "border-transparent bg-destructive/10 text-destructive";
      default:
        return "border-transparent bg-muted text-muted-foreground";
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
      // Bookings look forward: compare calendar days from today (local time).
      const startOfToday = new Date();
      startOfToday.setHours(0, 0, 0, 0);
      const dayOffset = (booking: Booking) => {
        const d = new Date(booking.bookingDate);
        d.setHours(0, 0, 0, 0);
        return Math.round((d.getTime() - startOfToday.getTime()) / 86_400_000);
      };
      const ranges: Record<string, [number, number]> = {
        today: [0, 0],
        tomorrow: [1, 1],
        "this-week": [0, 6], // today + next 6 days
        "next-week": [7, 13],
      };
      const range = ranges[dateFilter];
      if (range) {
        filtered = filtered.filter((booking) => {
          const off = dayOffset(booking);
          return off >= range[0] && off <= range[1];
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
        <div className="font-mono text-sm text-muted-foreground">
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
          <div className="text-sm text-muted-foreground">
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
          <Users className="h-4 w-4 text-muted-foreground" />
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
            <Calendar className="h-4 w-4 text-muted-foreground" />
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
          <Clock className="h-4 w-4 text-muted-foreground" />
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
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium">
                {date.toLocaleDateString()}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="h-3 w-3 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">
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
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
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
                  <SelectItem value="SEATED">Seated</SelectItem>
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
                  <SelectItem value="this-week">Next 7 days</SelectItem>
                  <SelectItem value="next-week">The week after</SelectItem>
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
                      className="cursor-pointer hover:bg-muted/50 transition-colors"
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
                      <p className="text-muted-foreground">
                        {dateFilter === "today" && !searchValue && statusFilter === "all"
                          ? "No bookings for today."
                          : "No bookings match these filters."}
                      </p>
                      {dateFilter !== "all" && bookings.length > 0 && (
                        <Button
                          variant="link"
                          size="sm"
                          className="mt-1"
                          onClick={() => setDateFilter("all")}
                        >
                          Show all dates
                        </Button>
                      )}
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

      {/* Booking card: reads like the confirmation a guest would get, with the next step at the bottom. */}
      <Dialog open={showBookingDetails} onOpenChange={handleCloseModal}>
        <DialogContent
          className={cn(
            "max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-md gap-0 overflow-y-auto rounded-3xl p-0",
            // The built-in close button sits on the coloured header.
            "[&>button]:right-3 [&>button]:top-3 [&>button]:rounded-full [&>button]:!bg-black/15 [&>button]:p-2 [&>button]:!text-current [&>button]:opacity-100 [&>button]:hover:!bg-black/25",
            selectedBooking && CLOSED.includes(selectedBooking.status) ? "[&>button]:text-foreground" : "[&>button]:text-primary-foreground"
          )}
        >
          {selectedBooking && (() => {
            const b = selectedBooking;
            const day = new Date(b.bookingDate.slice(0, 10) + "T12:00:00"); // the booked calendar day, no timezone shift
            const closed = CLOSED.includes(b.status);
            const steps = nextSteps(b.status);
            return (
              <>
                {/* Header: the reservation at a glance */}
                <div
                  className={cn(
                    "relative overflow-hidden px-6 pb-14 pt-6",
                    closed ? "bg-muted text-foreground" : "bg-primary text-primary-foreground"
                  )}
                >
                  <div
                    aria-hidden
                    className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-current opacity-[0.07]"
                  />
                  <div
                    aria-hidden
                    className="pointer-events-none absolute -bottom-20 -left-10 h-40 w-40 rounded-full bg-current opacity-[0.05]"
                  />
                  <p className="relative pr-10 text-xs font-semibold uppercase tracking-[0.18em] opacity-80">{HEADLINE[b.status]}</p>
                  <div className="relative mt-3 flex items-end justify-between gap-4">
                    <div className="min-w-0">
                      <DialogTitle className="text-3xl font-extrabold leading-tight tracking-tight">
                        Table for {b.numberOfGuests}
                      </DialogTitle>
                      <p className="mt-1 truncate text-sm opacity-90">
                        {b.customerName} · {whenLabel(b.bookingDate, new Date())}
                      </p>
                    </div>
                    {/* Calendar-page tile */}
                    <div className="w-[72px] shrink-0 overflow-hidden rounded-2xl bg-card text-center text-foreground shadow-elevated">
                      <p className="bg-foreground py-1 text-[11px] font-bold uppercase tracking-widest text-background">
                        {day.toLocaleDateString(undefined, { month: "short" })}
                      </p>
                      <p className="pt-1 text-3xl font-extrabold leading-none tabular-nums">{day.getDate()}</p>
                      <p className="pb-2 pt-0.5 text-[11px] font-medium text-muted-foreground">
                        {day.toLocaleDateString(undefined, { weekday: "short" })}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Time strip, lifted over the header edge like a ticket stub */}
                <div className="relative -mt-9 px-5">
                  <dl className="grid grid-cols-3 divide-x divide-border rounded-2xl border border-border bg-card text-center shadow-soft">
                    {[
                      ["Arrive", clock(b.startTime)],
                      ["Until", clock(b.endTime)],
                      ["Table", b.table?.name ?? "Not set"],
                    ].map(([k, v]) => (
                      <div key={k} className="px-2 py-3">
                        <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{k}</dt>
                        <dd className={cn("mt-0.5 truncate font-bold", v === "Not set" && "font-medium text-muted-foreground")}>{v}</dd>
                      </div>
                    ))}
                  </dl>
                  <span
                    className={cn(
                      "absolute -top-3 right-8 -rotate-6 rounded-full border-2 bg-card px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-widest shadow-soft",
                      STAMP[b.status]
                    )}
                  >
                    {STATUS_WORD[b.status]}
                  </span>
                </div>

                <div className="space-y-5 px-6 pb-6 pt-5">
                  {/* Guest */}
                  <section aria-label="Guest" className="flex items-center gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-base font-bold text-primary">
                      {(b.customerName || "?").charAt(0).toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{b.customerName}</p>
                      <p className="truncate text-sm text-muted-foreground">{b.customerEmail}</p>
                    </div>
                    <div className="flex gap-1.5">
                      {b.customerPhone && (
                        <a
                          href={`tel:${b.customerPhone}`}
                          aria-label={`Call ${b.customerName}`}
                          className="flex h-11 w-11 items-center justify-center rounded-full border border-border hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <Phone className="h-4 w-4" aria-hidden />
                        </a>
                      )}
                      <a
                        href={`mailto:${b.customerEmail}`}
                        aria-label={`Email ${b.customerName}`}
                        className="flex h-11 w-11 items-center justify-center rounded-full border border-border hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <Mail className="h-4 w-4" aria-hidden />
                      </a>
                    </div>
                  </section>

                  {/* Their note, shown like a handwritten card */}
                  {b.specialRequests && (
                    <figure className="relative rounded-2xl border border-dashed border-primary/40 bg-primary/5 px-4 pb-3 pt-4">
                      <MessageSquare className="absolute -top-2.5 left-4 h-5 w-5 rounded bg-card p-0.5 text-primary" aria-hidden />
                      <figcaption className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">They asked for</figcaption>
                      <blockquote className="mt-1 text-sm italic leading-relaxed">“{b.specialRequests}”</blockquote>
                    </figure>
                  )}

                  {/* Next step */}
                  {steps.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {steps.map((st) => (
                        <Button
                          key={st.status}
                          variant={st.main ? "default" : "outline"}
                          className={cn(
                            "h-11 rounded-full",
                            st.main ? "basis-full" : "flex-1",
                            st.danger && "text-destructive hover:bg-destructive/10 hover:text-destructive"
                          )}
                          onClick={() => handleUpdateBookingStatus(b.id, st.status as Booking["status"])}
                        >
                          {st.main && <CheckCircle className="mr-2 h-4 w-4" aria-hidden />}
                          {st.label}
                        </Button>
                      ))}
                    </div>
                  ) : (
                    <p className="rounded-2xl bg-muted px-4 py-3 text-center text-sm text-muted-foreground">
                      This booking is closed. Nothing left to do.
                    </p>
                  )}

                  <p className="flex flex-wrap justify-between gap-x-4 gap-y-1 border-t border-dashed border-border pt-4 text-xs text-muted-foreground">
                    <span className="font-mono">Ref {b.bookingNumber}</span>
                    <span>
                      Booked{" "}
                      {new Date(b.createdAt).toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
                    </span>
                  </p>
                </div>
              </>
            );
          })()}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default BookingTable;
