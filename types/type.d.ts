import {
  Availability,
  Business,
  Category,
  Menu,
  SocialAccounts,
} from "@prisma/client";

export interface ICategory extends Category {
  menues?: IMenu[];
}

export interface IMenu extends Menu {
  categories: ICategory[];
}

export interface IAvailability extends Availability {}

export interface ISocialAccounts extends SocialAccounts {}

export interface IBusiness extends Business {
  categories?: ICategory[];
  menues?: IMenu[];
  availabilities?: IAvailability[];
  socialAccount?: ISocialAccounts;
}
