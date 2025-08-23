import { Booking } from "@prisma/client";
import type { IBusiness } from "./business";
import type { ITable } from "./table";

export interface IBooking extends Booking {
  business?: IBusiness;
  table?: ITable;
}
