"use client";

import { optionSummary } from "@restura/lib/menu/options";
import { orderCode } from "@restura/lib/orders/kitchen";
import { cn } from "@restura/lib/utils";
import { useAccess } from "@restura/components/dashboard/team/AccessProvider";
import { byChannel, needsAction, type Channel } from "@restura/lib/orders/channel";
import { getReceiptHeader } from "@restura/actions/live/action";
import useBusiness from "@restura/hooks/useBusiness";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@restura/components/ui/table";
import { Button } from "@restura/components/ui/button";
import { Input } from "@restura/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@restura/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@restura/components/ui/dialog";
import { Badge } from "@restura/components/ui/badge";
import { Skeleton } from "@restura/components/ui/skeleton";
import {
  MoreHorizontal,
  Eye,
  Clock,
  CheckCircle,
  XCircle,
  Truck,
  Package,
  AlertCircle,
  ArrowUpDown,
  Search,
  Filter,
  Globe,
  Rows3,
  UtensilsCrossed,
  Calendar,
  ChevronDown,
  Printer,
} from "lucide-react";
import { markPaidAtCounter, updateOrderStatus } from "@restura/actions/order/action";
import PaymentChip from "@restura/components/dashboard/order/PaymentChip";
import { paymentLabel } from "@restura/lib/payments/rules";
import { billLabel } from "@restura/lib/bills/rules";
import Busy from "@restura/components/custom/Busy";
import { useLiveFeed } from "@restura/components/dashboard/live/LiveFeedProvider";
import {
  showSuccessToast,
  showErrorToast,
} from "@restura/lib/utils/toast-utils";
import { OrderStatus } from "@prisma/client";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@restura/components/ui/select";

const money = (n: number) => `$${Number(n).toFixed(2)}`;
const STATUS_WORD: Record<OrderStatus, string> = {
  AWAITING_PAYMENT: "Awaiting payment", // never listed (lib/orders/shown.ts); here for completeness
  PENDING: "New",
  CONFIRMED: "Accepted",
  PREPARING: "Cooking",
  READY: "Ready",
  DELIVERED: "Done",
  CANCELLED: "Cancelled",
};
const TYPE_WORD = { DINE_IN: "Dine-in", TAKEAWAY: "Takeaway", DELIVERY: "Delivery" } as const;

interface Order {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  orderType: "DINE_IN" | "TAKEAWAY" | "DELIVERY";
  subtotal: number;
  deliveryCharge: number;
  /** The single deal discount, if any (already taken off total). */
  discount?: number;
  discountLabel?: string | null;
  total: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryAddress?: string;
  deliveryInstructions?: string;
  createdAt: Date;
  table?: { name: string } | null;
  bill?: { status: string; name: string | null; table: { name: string } | null } | null;
  paymentStatus: string;
  paymentMethod: string | null;
  orderItems: Array<{
    id: string;
    quantity: number;
    price: number;
    total: number;
    options?: unknown;
    note?: string | null;
    menu: {
      id: string;
      title: string;
      price: string;
    };
  }>;
}

interface OrderTableProps {
  orders: Order[];
  loading: boolean;
}

const OrderTable = ({ orders, loading }: OrderTableProps) => {
  const { refresh } = useLiveFeed();
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>(
    []
  );
  const [columnVisibility, setColumnVisibility] =
    React.useState<VisibilityState>({});
  const [rowSelection, setRowSelection] = React.useState({});
  const [selectedOrder, setSelectedOrder] = React.useState<Order | null>(null);
  const { businessId } = useBusiness();
  const [receiptHeader, setReceiptHeader] = React.useState<Awaited<ReturnType<typeof getReceiptHeader>>>(null);
  React.useEffect(() => {
    if (!businessId) return;
    getReceiptHeader(businessId)
      .then(setReceiptHeader)
      .catch(() => {}); // the receipt still works without the header
  }, [businessId]);
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const access = useAccess();
  const [statusFilter, setStatusFilter] = React.useState<string>("all");
  // Default to today: the dashboard is for running today's service.
  const [dateFilter, setDateFilter] = React.useState<string>("today");
  // Online orders (website pickup and delivery) first: nobody is standing at the counter for them.
  const [channel, setChannel] = React.useState<Channel>("online");

  const [searchValue, setSearchValue] = useState("");

  // ?q= from the dashboard search: show matches from any date.
  const q = useSearchParams().get("q");
  useEffect(() => {
    if (!q) return;
    setSearchValue(q);
    setDateFilter("all");
    setChannel("all");
  }, [q]);

  // Filtering logic
  const inRange = React.useMemo(() => {
    let filtered = [...orders];
    if (searchValue) {
      filtered = filtered.filter(
        (order) =>
          order.customerName
            .toLowerCase()
            .includes(searchValue.toLowerCase()) ||
          order.customerEmail.toLowerCase().includes(searchValue.toLowerCase()) ||
          order.orderNumber.toLowerCase().includes(searchValue.toLowerCase())
      );
    }
    if (dateFilter !== "all") {
      const today = new Date();
      if (dateFilter === "today") {
        filtered = filtered.filter((order) => {
          const d = new Date(order.createdAt);
          return d.toDateString() === today.toDateString();
        });
      } else if (dateFilter === "yesterday") {
        const yesterday = new Date(today);
        yesterday.setDate(today.getDate() - 1);
        filtered = filtered.filter((order) => {
          const d = new Date(order.createdAt);
          return d.toDateString() === yesterday.toDateString();
        });
      } else if (dateFilter === "week") {
        const weekAgo = new Date(today);
        weekAgo.setDate(today.getDate() - 7);
        filtered = filtered.filter((order) => {
          const d = new Date(order.createdAt);
          return d >= weekAgo && d <= today;
        });
      }
    }
    return filtered;
  }, [orders, searchValue, dateFilter]);
  // The tab counts follow the search and date, not the tab or status.
  const tabs = React.useMemo(
    () =>
      [
        { id: "online" as const, label: "Online", n: byChannel(inRange, "online").length, waiting: byChannel(inRange, "online").filter(needsAction).length },
        { id: "dine-in" as const, label: "Dine-in", n: byChannel(inRange, "dine-in").length, waiting: 0 },
        { id: "all" as const, label: "All", n: inRange.length, waiting: 0 },
      ],
    [inRange],
  );
  const filteredOrders = React.useMemo(
    () => byChannel(inRange, channel).filter((o) => statusFilter === "all" || o.status === statusFilter),
    [inRange, channel, statusFilter],
  );

  const columns: ColumnDef<Order>[] = [
    {
      accessorKey: "orderNumber",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-auto p-0 font-semibold"
          >
            Order #
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        );
      },
      cell: ({ row }) => (
        <div className="font-mono text-sm font-semibold text-foreground">
          {/* The short code customers see on their tracking page; search still matches the full number. */}
          #{orderCode(row.getValue("orderNumber") as string) ?? row.getValue("orderNumber")}
        </div>
      ),
    },
    {
      accessorKey: "orderType",
      header: "Type",
      cell: ({ row }) => {
        const orderType = row.getValue("orderType") as string;
        const getOrderTypeColor = (type: string) => {
          switch (type) {
            case "DINE_IN":
              return "border-transparent bg-muted text-foreground";
            case "TAKEAWAY":
              return "border-transparent bg-muted text-foreground";
            case "DELIVERY":
              return "border-transparent bg-muted text-foreground";
            default:
              return "border-transparent bg-muted text-muted-foreground";
          }
        };
        return (
          <Badge className={getOrderTypeColor(orderType)}>
            {orderType.replace("_", " ")}
          </Badge>
        );
      },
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
          <p className="font-medium text-foreground">
            {row.getValue("customerName")}
          </p>
          <p className="text-xs text-muted-foreground">
            {row.original.customerEmail}
          </p>
        </div>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => {
        const status = row.getValue("status") as OrderStatus;
        return (
          <div className="flex items-center space-x-2">
            {getStatusIcon(status)}
            <Badge variant="outline" className={getStatusBadge(status)}>
              {status}
            </Badge>
          </div>
        );
      },
    },
    {
      id: "orderDateTime",
      accessorFn: (row) => row.createdAt,
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-auto p-0 font-semibold"
          >
            Date & Time
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        );
      },
      cell: ({ row }) => (
        <div className="space-y-1">
          <div className="text-sm font-medium text-foreground">
            {new Date(row.original.createdAt).toLocaleDateString()}
          </div>
          <div className="text-xs text-muted-foreground flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {new Date(row.original.createdAt).toLocaleTimeString()}
          </div>
        </div>
      ),
    },
    {
      accessorKey: "orderItems",
      header: "Items",
      cell: ({ row }) => (
        <div className="flex items-center space-x-2">
          <Package className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-medium">
            {row.original.orderItems.length} items
          </span>
        </div>
      ),
    },
    {
      accessorKey: "total",
      header: ({ column }) => {
        return (
          <div className="text-right">
            <Button
              variant="ghost"
              onClick={() =>
                column.toggleSorting(column.getIsSorted() === "asc")
              }
              className="h-auto p-0 font-semibold"
            >
              Amount
              <ArrowUpDown className="ml-2 h-4 w-4" />
            </Button>
          </div>
        );
      },
      cell: ({ row }) => {
        const total = parseFloat(row.getValue("total"));
        const deliveryCharge = row.original.deliveryCharge;
        const formatted = new Intl.NumberFormat("en-US", {
          style: "currency",
          currency: "USD",
        }).format(total);

        return (
          <div className="text-right">
            <div className="font-semibold text-foreground">{formatted}</div>
            <PaymentChip paymentStatus={row.original.paymentStatus} paymentMethod={row.original.paymentMethod} className="mt-1" />
            {deliveryCharge > 0 && (
              <div className="text-xs text-muted-foreground">
                +${deliveryCharge.toFixed(2)} delivery
              </div>
            )}
            {!!row.original.discount && (
              <div className="text-xs text-success">
                −${row.original.discount.toFixed(2)} {row.original.discountLabel ?? "discount"}
              </div>
            )}
          </div>
        );
      },
    },
    {
      id: "actions",
      enableHiding: false,
      cell: ({ row }) => {
        const order = row.original;

        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 p-0">
                <span className="sr-only">Open menu</span>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuCheckboxItem
                onClick={() => handleViewOrder(order)}
                className="cursor-pointer"
              >
                <Eye className="h-4 w-4 mr-2" />
                View Details
              </DropdownMenuCheckboxItem>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

  const table = useReactTable({
    data: filteredOrders,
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

  // Debug: log data passed to table and table rows
  // Debug logging removed for production

  useEffect(() => {
    // This useEffect is now redundant as filtering is done in React.useMemo
    // Keeping it for now, but it will be removed if not used elsewhere.
  }, [orders, searchValue, statusFilter, dateFilter, channel]);

  const getStatusIcon = (status: OrderStatus) => {
    switch (status) {
      case "PENDING":
        return <Clock className="h-4 w-4 text-warning" />;
      case "CONFIRMED":
        return <CheckCircle className="h-4 w-4 text-info" />;
      case "PREPARING":
        return <Package className="h-4 w-4 text-primary" />;
      case "READY":
        return <Truck className="h-4 w-4 text-success" />;
      case "DELIVERED":
        return <CheckCircle className="h-4 w-4 text-muted-foreground" />;
      case "CANCELLED":
        return <XCircle className="h-4 w-4 text-destructive" />;
      default:
        return <AlertCircle className="h-4 w-4 text-muted-foreground" />;
    }
  };

  // Same colour language as components/custom/StatusBadge
  const getStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case "PENDING":
        return "border-transparent bg-warning/10 text-warning";
      case "CONFIRMED":
        return "border-transparent bg-info/10 text-info";
      case "PREPARING":
        return "border-transparent bg-accent text-accent-foreground";
      case "READY":
        return "border-transparent bg-success/10 text-success";
      case "CANCELLED":
        return "border-transparent bg-destructive/10 text-destructive";
      default:
        return "border-transparent bg-muted text-muted-foreground";
    }
  };


  const handleViewOrder = (order: Order) => {
    setSelectedOrder(order);
    setIsModalOpen(true);
  };

  const [marking, setMarking] = React.useState<"CASH" | "CARD" | null>(null);
  const handleMarkPaid = async (method: "CASH" | "CARD") => {
    if (!selectedOrder) return;
    setMarking(method);
    try {
      await markPaidAtCounter(selectedOrder.id, method);
      setSelectedOrder({ ...selectedOrder, paymentStatus: "PAID", paymentMethod: method });
      refresh();
      showSuccessToast("Marked paid", method === "CASH" ? "Paid in cash" : "Paid by card");
    } catch {
      showErrorToast("Couldn't mark it paid", "Refresh and try again.");
    } finally {
      setMarking(null);
    }
  };

  const handleStatusUpdate = async (newStatus: OrderStatus) => {
    if (selectedOrder) {
      try {
        await updateOrderStatus(selectedOrder.id, newStatus);
        refresh(); // live feed sees the change and the list reloads right away
        showSuccessToast(
          "Status Updated",
          `Order status updated to ${newStatus}`
        );
        setIsModalOpen(false);
        setSelectedOrder(null);
      } catch {
        showErrorToast("Error", "Failed to update order status");
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Where orders came from: Online first */}
      <div role="tablist" aria-label="Order source" className="inline-flex flex-wrap gap-1 rounded-full border border-border bg-card p-1">
        {tabs.map((t) => {
          const active = channel === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setChannel(t.id)}
              className={cn(
                "inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                active ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {t.id === "online" ? <Globe className="h-4 w-4" aria-hidden /> : t.id === "dine-in" ? <UtensilsCrossed className="h-4 w-4" aria-hidden /> : <Rows3 className="h-4 w-4" aria-hidden />}
              {t.label}
              <span className={cn("min-w-[1.5rem] rounded-full px-1.5 text-xs tabular-nums", active ? "bg-primary-foreground/20" : "bg-muted")}>{t.n}</span>
              {t.waiting > 0 && (
                <span className={cn("rounded-full px-2 py-0.5 text-xs font-bold", active ? "bg-primary-foreground text-primary" : "bg-warning/20 text-foreground")}>
                  {t.waiting} to handle
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Enhanced Search and Filters */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search orders..."
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              className="pl-10 max-w-sm"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[180px] border-border">
              <Filter className="mr-2 h-4 w-4" />
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="PENDING">Pending</SelectItem>
              <SelectItem value="CONFIRMED">Confirmed</SelectItem>
              <SelectItem value="PREPARING">Preparing</SelectItem>
              <SelectItem value="READY">Ready</SelectItem>
              <SelectItem value="DELIVERED">Delivered</SelectItem>
              <SelectItem value="CANCELLED">Cancelled</SelectItem>
            </SelectContent>
          </Select>
          <Select value={dateFilter} onValueChange={setDateFilter}>
            <SelectTrigger className="w-[180px] border-border">
              <Calendar className="mr-2 h-4 w-4" />
              <SelectValue placeholder="Filter by date" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Dates</SelectItem>
              <SelectItem value="today">Today</SelectItem>
              <SelectItem value="yesterday">Yesterday</SelectItem>
              <SelectItem value="week">This Week</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="border-border">
              Columns <ChevronDown className="ml-2 h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {table
              .getAllColumns()
              .filter((column) => column.getCanHide())
              .map((column) => {
                return (
                  <DropdownMenuCheckboxItem
                    key={column.id}
                    className="capitalize"
                    checked={column.getIsVisible()}
                    onCheckedChange={(value) =>
                      column.toggleVisibility(!!value)
                    }
                  >
                    {column.id}
                  </DropdownMenuCheckboxItem>
                );
              })}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Enhanced Table */}
      <div className="overflow-hidden rounded-xl border border-border/70 bg-card">
        <div className="max-h-[calc(100vh-15rem)] overflow-auto">
          <Table>
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow
                  key={headerGroup.id}
                  className="bg-muted hover:bg-muted"
                >
                  {headerGroup.headers.map((header) => {
                    return (
                      <TableHead
                        key={header.id}
                        className="font-semibold text-muted-foreground py-4"
                      >
                        {header.isPlaceholder
                          ? null
                          : flexRender(
                              header.column.columnDef.header,
                              header.getContext()
                            )}
                      </TableHead>
                    );
                  })}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {loading ? (
                // Skeleton loading rows
                Array.from({ length: 5 }).map((_, index) => (
                  <TableRow key={`order-skeleton-${index}`}>
                    <TableCell>
                      <Skeleton className="h-4 w-20" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-4 w-16" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-4 w-24" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-4 w-20" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-4 w-16" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-4 w-24" />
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
                    className="hover:bg-muted/50 transition-colors duration-200 cursor-pointer"
                    onClick={() => handleViewOrder(row.original)}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id} className="py-4">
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
                    <div className="flex flex-col items-center justify-center py-8">
                      <Package className="h-8 w-8 text-muted-foreground mb-2" />
                      <p className="text-muted-foreground">
                        {dateFilter === "today" && !searchValue && statusFilter === "all"
                          ? "No orders yet today."
                          : "No orders match these filters."}
                      </p>
                      {dateFilter !== "all" && orders.length > 0 && (
                        <Button
                          variant="link"
                          size="sm"
                          className="mt-1"
                          onClick={() => setDateFilter("all")}
                        >
                          Show all dates
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Enhanced Pagination */}
      <div className="flex items-center justify-between">
        <div className="flex-1 text-sm text-muted-foreground">
          {table.getFilteredSelectedRowModel().rows.length} of{" "}
          {table.getFilteredRowModel().rows.length} row(s) selected.
        </div>
        <div className="flex items-center space-x-2">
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

      {/* Order Details Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-h-[92dvh] max-w-md gap-4 overflow-y-auto border-0 bg-transparent p-3 shadow-none sm:p-0 [&>button]:right-2 [&>button]:top-2 [&>button]:z-10">
          {selectedOrder && (
            <>
              <DialogTitle className="sr-only">
                Receipt for order #{orderCode(selectedOrder.orderNumber) ?? selectedOrder.orderNumber}
              </DialogTitle>

              {/* The paper slip. Monospace and dashed rules read as a till receipt. */}
              <article
                className="print-receipt receipt-edge relative bg-card px-6 pb-8 pt-6 font-mono text-[13px] leading-relaxed text-foreground shadow-elevated"
              >
                <header className="text-center">
                  <p className="text-base font-bold uppercase tracking-[0.2em]">{receiptHeader?.name ?? "Receipt"}</p>
                  {receiptHeader?.address && <p className="text-muted-foreground">{receiptHeader.address}</p>}
                  {receiptHeader?.phone && <p className="text-muted-foreground">{receiptHeader.phone}</p>}
                </header>

                <hr className="my-3 border-dashed border-foreground/30" />

                <dl className="space-y-0.5">
                  {[
                    ["Order", `#${orderCode(selectedOrder.orderNumber) ?? selectedOrder.orderNumber}`],
                    [
                      "Date",
                      new Date(selectedOrder.createdAt).toLocaleString(undefined, {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                        hour: "numeric",
                        minute: "2-digit",
                      }),
                    ],
                    ["Type", TYPE_WORD[selectedOrder.orderType]],
                    ...(selectedOrder.table?.name ? [["Table", selectedOrder.table.name]] : []),
                    ["Status", STATUS_WORD[selectedOrder.status]],
                    ["Payment", paymentLabel(selectedOrder)],
                    ...(selectedOrder.bill ? [["Bill", `${billLabel({ tableName: selectedOrder.bill.table?.name ?? null, name: selectedOrder.bill.name })}${selectedOrder.bill.status === "OPEN" ? " · open" : ""}`]] : []),
                  ].map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-4">
                      <dt className="uppercase text-muted-foreground">{k}</dt>
                      <dd className="text-right font-semibold">{v}</dd>
                    </div>
                  ))}
                </dl>

                <hr className="my-3 border-dashed border-foreground/30" />

                <ul className="space-y-1.5" aria-label="Items">
                  {selectedOrder.orderItems.map((item) => {
                    const detail = optionSummary(item.options, item.note);
                    return (
                      <li key={item.id}>
                        <div className="flex gap-3">
                          <span className="w-6 shrink-0 tabular-nums">{item.quantity}</span>
                          <span className="min-w-0 flex-1 font-semibold uppercase">{item.menu.title}</span>
                          <span className="tabular-nums">{money(item.total)}</span>
                        </div>
                        {(detail || item.quantity > 1) && (
                          <div className="pl-9 text-muted-foreground">
                            {detail && <p>{detail}</p>}
                            {item.quantity > 1 && <p>@ {money(item.price)} each</p>}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>

                <hr className="my-3 border-dashed border-foreground/30" />

                <dl className="space-y-0.5">
                  <div className="flex justify-between">
                    <dt>Subtotal ({selectedOrder.orderItems.reduce((n, i) => n + i.quantity, 0)} items)</dt>
                    <dd className="tabular-nums">{money(selectedOrder.subtotal)}</dd>
                  </div>
                  {selectedOrder.deliveryCharge > 0 && (
                    <div className="flex justify-between">
                      <dt>Delivery</dt>
                      <dd className="tabular-nums">{money(selectedOrder.deliveryCharge)}</dd>
                    </div>
                  )}
                  {!!selectedOrder.discount && (
                    <div className="flex justify-between gap-3">
                      <dt className="truncate">Discount{selectedOrder.discountLabel ? ` (${selectedOrder.discountLabel})` : ""}</dt>
                      <dd className="tabular-nums">−{money(selectedOrder.discount)}</dd>
                    </div>
                  )}
                </dl>
                <div className="mt-2 flex justify-between border-y-2 border-double border-foreground/60 py-2 text-base font-bold">
                  <span>TOTAL</span>
                  <span className="tabular-nums">{money(selectedOrder.total)}</span>
                </div>

                <section aria-label="Customer" className="mt-4 space-y-0.5">
                  <p className="uppercase text-muted-foreground">Customer</p>
                  <p className="font-semibold">{selectedOrder.customerName}</p>
                  {selectedOrder.customerPhone && (
                    <a href={`tel:${selectedOrder.customerPhone}`} className="block underline-offset-4 hover:underline">
                      {selectedOrder.customerPhone}
                    </a>
                  )}
                  {selectedOrder.customerEmail && (
                    <a href={`mailto:${selectedOrder.customerEmail}`} className="block break-all underline-offset-4 hover:underline">
                      {selectedOrder.customerEmail}
                    </a>
                  )}
                  {selectedOrder.orderType === "DELIVERY" && selectedOrder.deliveryAddress && (
                    <>
                      <p className="pt-2 uppercase text-muted-foreground">Deliver to</p>
                      <p>{selectedOrder.deliveryAddress}</p>
                    </>
                  )}
                  {selectedOrder.deliveryInstructions && (
                    <p className="pt-2">Note: “{selectedOrder.deliveryInstructions}”</p>
                  )}
                </section>

                <hr className="my-3 border-dashed border-foreground/30" />
                <p className="text-center uppercase tracking-[0.2em] text-muted-foreground">Thank you</p>
              </article>

              {/* Dashboard controls, outside the paper so they don't print. */}
              {/* A round on an open bill is paid with the whole bill (floor plan or Counter), not on its own. */}
              {selectedOrder.paymentStatus === "UNPAID" && selectedOrder.bill?.status === "OPEN" && selectedOrder.status !== "CANCELLED" && (
                <p className="rounded-2xl bg-card p-3 text-sm text-muted-foreground shadow-elevated">On an open bill: settle it from the floor plan or the Counter.</p>
              )}
              {access.has("bills.pay") && selectedOrder.paymentStatus === "UNPAID" && selectedOrder.bill?.status !== "OPEN" && selectedOrder.total > 0 && selectedOrder.status !== "CANCELLED" && (
                <section aria-label="Payment" className="flex flex-wrap items-center gap-2 rounded-2xl bg-card p-3 shadow-elevated">
                  <h4 className="mr-auto text-sm font-medium text-muted-foreground">Unpaid · mark paid</h4>
                  {(["CASH", "CARD"] as const).map((m) => (
                    <Button key={m} type="button" size="sm" variant="outline" className="rounded-full" disabled={!!marking} onClick={() => handleMarkPaid(m)}>
                      {marking === m ? <Busy>Saving…</Busy> : m === "CASH" ? "Cash" : "Card"}
                    </Button>
                  ))}
                </section>
              )}
              <section aria-label="Change status" className="rounded-2xl bg-card p-3 shadow-elevated">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <h4 className="text-sm font-medium text-muted-foreground">{access.has("orders.status") ? "Change status" : "Receipt"}</h4>
                  <Button type="button" variant="outline" size="sm" className="rounded-full" onClick={() => window.print()}>
                    <Printer className="mr-2 h-4 w-4" aria-hidden />
                    Print receipt
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(["PENDING", "CONFIRMED", "PREPARING", "READY", "DELIVERED", "CANCELLED"] as OrderStatus[]).filter((st) => access.has(st === "CANCELLED" ? "orders.cancel" : "orders.status")).map(
                    (status) => (
                      <Button
                        key={status}
                        variant={selectedOrder.status === status ? "default" : "outline"}
                        size="sm"
                        // The current status: icon takes the button's text colour and the button stays solid.
                        className={cn("rounded-full", selectedOrder.status === status && "disabled:opacity-100 [&_svg]:text-current")}
                        aria-pressed={selectedOrder.status === status}
                        onClick={() => handleStatusUpdate(status)}
                        disabled={selectedOrder.status === status}
                      >
                        {getStatusIcon(status)}
                        {STATUS_WORD[status]}
                      </Button>
                    )
                  )}
                </div>
              </section>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default OrderTable;
