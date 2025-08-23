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
import { Category } from "@prisma/client";
import CategoryActions from "./CategoryActions";
import { Search, Tags, Sparkles, Award, Tag, FolderOpen } from "lucide-react";

import {
  ColumnDef,
  ColumnFiltersState,
  flexRender,
  getCoreRowModel,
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
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>(
    []
  );

  const columns: ColumnDef<ICategoryTable, any>[] = [
    {
      header: "Code",
      id: "mnemonics",
      cell: ({ row }) => {
        return (
          <Badge
            variant="secondary"
            className="bg-purple-100 text-purple-700 border-purple-200 font-mono text-xs"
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
          <p className="font-semibold text-gray-900">{row.original.title}</p>
          <p className="text-xs text-gray-500 line-clamp-2">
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
          <p className="text-sm text-gray-600 line-clamp-2">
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
    categories.forEach((category, index) => {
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
    getPaginationRowModel: getPaginationRowModel(),
  });

  return (
    <div className="space-y-6">
      {/* Enhanced Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
        <Input
          placeholder="Search categories..."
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
                    key={`header-${group.id || index}`}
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
      {categories?.length ? (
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
      {!categories?.length ? (
        <div className="flex flex-col items-center justify-center py-12 px-6 border-2 border-dashed border-gray-200 rounded-xl bg-gray-50">
          <div className="p-4 bg-white rounded-full shadow-sm mb-4">
            <Tags className="h-8 w-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            No categories yet
          </h3>
          <p className="text-gray-600 text-center max-w-md">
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
