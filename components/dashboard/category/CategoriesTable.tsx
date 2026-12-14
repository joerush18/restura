"use client";

import React, { useEffect, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@restura/components/ui/table";
import { Category } from "@prisma/client";
import CategoryActions from "./CategoryActions";
import { Search, Tags, Sparkles, Tag } from "lucide-react";

import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { Button } from "@restura/components/ui/button";
import { ICategory } from "@restura/types";
import { getMnemonic } from "@restura/lib/utils";
import { Input } from "@restura/components/ui/input";
import { Badge } from "@restura/components/ui/badge";

type ICategoryTable = Pick<Category, "id" | "title" | "description">;

const CategoriesTable = ({ categories }: { categories: ICategory[] }) => {

  const columns: ColumnDef<ICategoryTable, any>[] = [
    {
      header: "Code",
      id: "mnemonics",
      cell: ({ row }) => {
        return (
          <Badge
            variant="secondary"
            className="bg-chart-3/10 text-chart-3 border-chart-3/20 font-mono text-xs"
          >
            <Tag className="h-3 w-3 mr-1" />
            {getMnemonic(row.original.title)}
          </Badge>
        );
      },
    },
    {
      accessorKey: "title",
      header: "Category Name",
      cell: ({ row }) => (
        <div className="space-y-1">
          <p className="font-semibold text-foreground">{row.original.title}</p>
          <p className="text-xs text-muted-foreground line-clamp-2">
            {row.original.description}
          </p>
        </div>
      ),
    },
    {
      accessorKey: "description",
      header: "Description",
      cell: ({ row }) => (
        <div className="max-w-xs">
          <p className="text-sm text-muted-foreground line-clamp-2">
            {row.original.description || "No description provided"}
          </p>
        </div>
      ),
    },
    {
      header: "Actions",
      id: "actions",
      cell: ({ row }) => {
        return <CategoryActions categoryId={row.original.id} />;
      },
    },
  ];

  const data: ICategoryTable[] = useMemo(() => {
    const data: ICategoryTable[] = [];
    categories.forEach((category) => {
      const _row = {
        id: category.id,
        title: category.title,
        description: category.description,
        mnemonics: getMnemonic(category.title),
      };
      data.push(_row);
    });
    return data;
  }, [categories]);

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  // ?q= from the dashboard search pre-fills the filter.
  const q = useSearchParams().get("q");
  useEffect(() => {
    if (q) table.getColumn("title")?.setFilterValue(q);
  }, [q, table]);

  return (
    <div className="space-y-6">
      {/* Enhanced Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search categories..."
          value={(table.getColumn("title")?.getFilterValue() as string) ?? ""}
          onChange={(event) =>
            table.getColumn("title")?.setFilterValue(event.target.value)
          }
          className="pl-10 max-w-sm"
        />
      </div>

      {/* Enhanced Table */}
      <div className="overflow-hidden rounded-xl border border-border/70 bg-card">
        <div className="max-h-[calc(100vh-15rem)] overflow-auto">
          <Table>
            <TableHeader>
              {table.getHeaderGroups()?.map((group, index) => {
                return (
                  <TableRow
                    key={`header-${group.id || index}`}
                    className="bg-muted hover:bg-muted"
                  >
                    {group.headers.map((header) => {
                      return (
                        <TableHead
                          key={`header-${header.id}`}
                          className="font-semibold text-foreground py-4"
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
                        className="hover:bg-muted/50 transition-colors duration-200"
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
      {categories?.length ? (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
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
              className="border-border hover:bg-muted/50"
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              className="border-border hover:bg-muted/50"
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}

      {/* Enhanced Empty State */}
      {!categories?.length ? (
        <div className="flex flex-col items-center justify-center py-12 px-6 border-2 border-dashed border-border rounded-lg bg-muted">
          <div className="p-4 bg-card rounded-full shadow-soft mb-4">
            <Tags className="h-8 w-8 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-semibold text-foreground mb-2">
            No categories yet
          </h3>
          <p className="text-muted-foreground text-center max-w-md">
            Organize your menu by creating categories to group similar dishes
            and make it easier for customers to browse.
          </p>
          <Button className="mt-4 bg-primary hover:bg-primary/90">
            <Sparkles className="h-4 w-4 mr-2" />
            Add First Category
          </Button>
        </div>
      ) : null}
    </div>
  );
};

export default CategoriesTable;
