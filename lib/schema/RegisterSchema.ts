"use client";

import * as z from "zod";

const RegisterSchema = z
  .object({
    restaurantPresence: z.enum(["online", "both"], {
      required_error: "You need to select a value",
    }),
    email: z
      .string({
        required_error: "Email is required",
      })
      .email({
        message: "Invalid email address",
      }),
    name: z
      .string({
        required_error: "Name is required",
      })
      .min(4, {
        message: "Name is required",
      })
      .max(15),
    type: z
      .string({
        required_error: "Type is required",
      })
      .min(2),
    country: z.string({
      required_error: "Country is required",
    }),
    address: z
      .string({
        required_error: "Address is required",
      })
      .min(4),
    phone: z
      .string({
        required_error: "Phone is required",
      })
      .min(10),
  })
  .refine(
    (data) => {
      // You can add custom validation logic here if needed
      // For example, check if the date is in the future, etc.
      return true;
    },
    { message: "Custom validation failed" }
  );

export interface IRegisterValue extends z.infer<typeof RegisterSchema> {
  // Add any additional properties or overrides for the interface
}

export default RegisterSchema;
