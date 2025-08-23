import { Table, TableStatus } from "@prisma/client";
import type { IBusiness } from "./business";
import type { IBooking } from "./booking";

export interface ITable extends Table {
  business?: IBusiness;
  bookings?: IBooking[];
  status?: ITableStatus;
}

export interface ITableStatus extends TableStatus {
  table?: ITable;
}
