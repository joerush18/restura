import {
  Business,
  Availability,
  SocialAccounts,
  BankDetail,
} from "@prisma/client";
import type { ICategory } from "./menu";
import type { IMenu } from "./menu";

export interface IBusiness extends Business {
  categories?: ICategory[];
  menues?: IMenu[];
  availabilities?: IAvailability[];
  socialAccount?: ISocialAccounts;
  bankDetail?: BankDetail;
}

export interface IAvailability extends Availability {}

export interface ISocialAccounts extends SocialAccounts {}

export interface IBankDetail extends BankDetail {}
