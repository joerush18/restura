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
import { FolderSearch2 } from "lucide-react";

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
          <Image
            src={row.original.image ?? "/images/herbs-logo.png"}
            width={50}
            height={50}
            alt={row.original.title}
            className="rounded-full"
          />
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
      accessorKey: "price",
      header: "Price ($)",
    },
    {
      header: "Categories",
      id: "categories",
      cell: ({ row }) => {
        return (
          <div className="flex items-center space-x-2">
            {row?.original?.categories.map((category, index) => {
              return (
                <p
                  key={index}
                  className="text-xs px-2 font-bold text-muted-foreground py-1 bg-gray-200 rounded-md"
                >
                  {getMnemonic(category.title)}
                </p>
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
        <Table className=" rounded-lg shadow-sm">
          <TableHeader>
            {table.getHeaderGroups()?.map((group, index) => {
              return (
                <TableRow key={`header-${index}`}>
                  {group.headers.map((header) => {
                    return (
                      <TableHead
                        key={`header-${header.id}`}
                        className="font-bold"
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
                            className="text-xs text-muted-foreground max-w-[150px] truncate"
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

      {menues?.length ? (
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
      {!menues?.length ? (
        <div className="flex flex-col p-6 items-center justify-center gap-2 border border-t-0">
          <FolderSearch2 className="h-6 w-6 text-primary" />
          <p className=" text-muted-foreground">No menu has been added yet</p>
        </div>
      ) : null}
    </div>
  );
};

export default MenuTable;
