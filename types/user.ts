import type { UserResource } from "@clerk/types";

export interface IUser extends UserResource {
  // Add any custom user properties here
}

// Form value types
export interface IRegisterValue {
  restaurantPresence: "online" | "both";
  type: string;
  email: string;
  name: string;
  country: string;
  address: string;
  phone: string;
}

export interface IProfileValue {
  name: string;
  email: string;
  phone: string;
  address: string;
  type: string;
  country: string;
  description: string;
  logo?: string;
}
