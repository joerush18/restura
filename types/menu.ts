import { Menu, Category } from "@prisma/client";
import type { IBusiness } from "./business";
import type { IOrderItem } from "./order";

export interface IMenu extends Menu {
  categories: ICategory[];
  orderItems?: IOrderItem[];
}

export interface ICategory extends Category {
  menues?: IMenu[];
  business?: IBusiness;
}
