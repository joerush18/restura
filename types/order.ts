import { Order, OrderItem, OrderStatus, OrderType } from "@prisma/client";
import type { IBusiness } from "./business";
import type { IMenu } from "./menu";
import type { IReview } from "./review";

export interface IOrder extends Order {
  orderItems: IOrderItem[];
  table?: { name: string } | null;
  business?: IBusiness;
  reviews?: IReview[];
}

export interface IOrderItem extends OrderItem {
  menu: IMenu;
  order?: IOrder;
}

export type { OrderStatus, OrderType };
