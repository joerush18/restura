import { Review } from "@prisma/client";
import type { IBusiness } from "./business";
import type { IOrder } from "./order";

export interface IReview extends Review {
  business?: IBusiness;
  order?: IOrder;
}
