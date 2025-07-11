"use client";

import React, { useMemo } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@restura/components/ui/table";
import { Search, Package, Sparkles, Receipt, Award, Tag } from "lucide-react";

import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { Button } from "@restura/components/ui/button";
import MenuActions from "./MenuActions";
import Image from "next/image";
import useBusiness from "@restura/hooks/useBusiness";
import { IMenu } from "@restura/types/type";
import { getMnemonic } from "@restura/lib/utils";
import { Input } from "@restura/components/ui/input";
import { Badge } from "@restura/components/ui/badge";

export type IMenuTable = Pick<
  IMenu,
  "id" | "title" | "description" | "image" | "price" | "categories"
>;

const MenuTable = ({ menues }: { menues: IMenu[] }) => {
  const { businessId } = useBusiness();
  const columns: ColumnDef<IMenuTable, any>[] = [
    {
      accessorKey: "index",
      header: "#",
    },
    {
      header: "Image",
      id: "image",
      cell: ({ row }) => {
        return (
          <div className="relative">
            <Image
              src={row.original.image ?? "/images/herbs-logo.png"}
              width={50}
              height={50}
              alt={row.original.title}
              className="rounded-xl object-cover border-2 border-gray-100 shadow-sm"
            />
            <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-400 rounded-full border-2 border-white"></div>
          </div>
        );
      },
    },
    {
      accessorKey: "title",
      header: "Title",
      cell: ({ row }) => (
        <div className="space-y-1">
          <p className="font-semibold text-gray-900">{row.original.title}</p>
          <p className="text-xs text-gray-500 line-clamp-2">
            {row.original.description}
          </p>
        </div>
      ),
    },
    {
      accessorKey: "price",
      header: "Price",
      cell: ({ row }) => (
        <div className="flex items-center space-x-2">
          <Badge
            variant="secondary"
            className="bg-green-100 text-green-700 border-green-200"
          >
            <Receipt className="h-3 w-3 mr-1" />${row.original.price}
          </Badge>
        </div>
      ),
    },
    {
      header: "Categories",
      id: "categories",
      cell: ({ row }) => {
        return (
          <div className="flex flex-wrap gap-1">
            {row?.original?.categories.map((category, index) => {
              return (
                <Badge
                  key={index}
                  variant="outline"
                  className="text-xs bg-blue-50 text-blue-700 border-blue-200"
                >
                  {getMnemonic(category.title)}
                </Badge>
              );
            })}
          </div>
        );
      },
    },
    {
      header: "Actions",
      id: "actions",
      cell: ({ row }) => {
        return <MenuActions menu={row.original} restaurantId={businessId} />;
      },
    },
  ];

  const data: IMenuTable[] = useMemo(() => {
    const data: IMenuTable[] = [];
    menues.forEach((menu, index) => {
      const _row = {
        index: index + 1,
        id: menu.id,
        title: menu.title,
        description: menu.description,
        image: menu.image,
        price: menu.price,
        categories: menu.categories,
      };
      data.push(_row);
    });
    return data;
  }, [menues]);

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  return (
    <div className="space-y-6">
      {/* Enhanced Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
        <Input
          placeholder="Search menu items..."
          value={(table.getColumn("title")?.getFilterValue() as string) ?? ""}
          onChange={(event) =>
            table.getColumn("title")?.setFilterValue(event.target.value)
          }
          className="pl-10 max-w-sm border-gray-200 focus:border-primary focus:ring-primary/20"
        />
      </div>

      {/* Enhanced Table */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="max-h-[calc(100vh-15rem)] overflow-auto">
          <Table>
            <TableHeader>
              {table.getHeaderGroups()?.map((group, index) => {
                return (
                  <TableRow
                    key={`header-${index}`}
                    className="bg-gray-50 hover:bg-gray-50"
                  >
                    {group.headers.map((header) => {
                      return (
                        <TableHead
                          key={`header-${header.id}`}
                          className="font-semibold text-gray-700 py-4"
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
                );
              })}
            </TableHeader>
            <TableBody>
              {table?.getRowModel()?.rows?.length
                ? table?.getRowModel()?.rows?.map((row) => {
                    return (
                      <TableRow
                        key={`row-${row.id}`}
                        className="hover:bg-gray-50 transition-colors duration-200"
                      >
                        {row.getVisibleCells().map((cell) => {
                          return (
                            <TableCell
                              key={`cell-${cell.id}`}
                              className="py-4 text-sm"
                            >
                              {flexRender(
                                cell.column.columnDef.cell,
                                cell.getContext()
                              )}
                            </TableCell>
                          );
                        })}
                      </TableRow>
                    );
                  })
                : null}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Enhanced Pagination */}
      {menues?.length ? (
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-600">
            Showing{" "}
            {table.getState().pagination.pageIndex *
              table.getState().pagination.pageSize +
              1}{" "}
            to{" "}
            {Math.min(
              (table.getState().pagination.pageIndex + 1) *
                table.getState().pagination.pageSize,
              table.getFilteredRowModel().rows.length
            )}{" "}
            of {table.getFilteredRowModel().rows.length} results
          </p>
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              className="border-gray-200 hover:bg-gray-50"
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              className="border-gray-200 hover:bg-gray-50"
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}

      {/* Enhanced Empty State */}
      {!menues?.length ? (
        <div className="flex flex-col items-center justify-center py-12 px-6 border-2 border-dashed border-gray-200 rounded-xl bg-gray-50">
          <div className="p-4 bg-white rounded-full shadow-sm mb-4">
            <Package className="h-8 w-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            No menu items yet
          </h3>
          <p className="text-gray-600 text-center max-w-md">
            Start building your menu by adding delicious dishes and categories
            to showcase your culinary offerings.
          </p>
          <Button className="mt-4 bg-primary hover:bg-primary/90">
            <Sparkles className="h-4 w-4 mr-2" />
            Add First Item
          </Button>
        </div>
      ) : null}
    </div>
  );
};

export default MenuTable;
