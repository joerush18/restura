import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getMnemonic(value: string) {
  return value.split(" ").map((item) => item.split("")[0].toUpperCase());
}
