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
import { FolderSearch2 } from "lucide-react";

import {
  ColumnDef,
  ColumnFiltersState,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { Button } from "@restura/components/ui/button";
import { ICategory } from "@restura/types/type";
import { getMnemonic } from "@restura/lib/utils";
import { Input } from "@restura/components/ui/input";

type ICategoryTable = Pick<Category, "id" | "title" | "description">;

const CategoriesTable = ({ categories }: { categories: ICategory[] }) => {
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>(
    []
  );

  const columns: ColumnDef<ICategoryTable, any>[] = [
    {
      header: "Mnemonics",
      id: "mnemonics",
      cell: ({ row }) => {
        return (
          <p className="text-xs px-2 font-bold text-muted-foreground py-1  rounded-md shrink-0">
            {getMnemonic(row.original.title)}
          </p>
        );
      },
    },
    {
      accessorKey: "title",
      header: "Title",
    },
    {
      accessorKey: "description",
      header: "Description",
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
    <div>
      <div>
        <Input
          placeholder="Search by title"
          value={(table.getColumn("title")?.getFilterValue() as string) ?? ""}
          onChange={(event) =>
            table.getColumn("title")?.setFilterValue(event.target.value)
          }
          className="max-w-sm"
        />
      </div>
      <div className="max-h-[calc(100vh-15rem)] overflow-auto rounded-md border mt-4">
        <Table className="shadow-sm ">
          <TableHeader>
            {table.getHeaderGroups()?.map((group, index) => {
              return (
                <TableRow key={`header-${index}`}>
                  {group.headers.map((header) => {
                    return (
                      <TableHead
                        key={`header-${header.id}`}
                        className="font-bold shrink-0"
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
                    <TableRow key={`row-${row.id}`}>
                      {row.getVisibleCells().map((cell) => {
                        return (
                          <TableCell
                            key={`cell-${cell.id}`}
                            className="text-xs text-muted-foreground truncate ..."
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
      {categories?.length ? (
        <div className="flex items-center justify-end space-x-2 py-4">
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
      ) : null}
      {!categories?.length ? (
        <div className="flex flex-col p-6 items-center justify-center gap-2 border border-b-0">
          <FolderSearch2 className="h-6 w-6 text-primary" />
          <p className=" text-muted-foreground">
            No category has been added yet
          </p>
        </div>
      ) : null}
    </div>
  );
};

export default CategoriesTable;
