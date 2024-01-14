"use client";

import * as z from "zod";

const ProfileSchema = z
  .object({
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
      }),
    description: z
      .string({
        required_error: "Description is required",
      })
      .min(8, {
        message: "Description should be 8 characters long.",
      }),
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

    // logo: z
    //   .string({
    //     required_error: "Logo is required",
    //   })
    //   .min(8),
  })
  .refine(
    (data) => {
      // You can add custom validation logic here if needed
      // For example, check if the date is in the future, etc.
      return true;
    },
    { message: "Custom validation failed" }
  );

export interface IProfileValue extends z.infer<typeof ProfileSchema> {
  // Add any additional properties or overrides for the interface
}

export default ProfileSchema;
