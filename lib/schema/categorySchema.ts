"use client";

import * as z from "zod";

const categorySchema = z
  .object({
    title: z
      .string({
        required_error: "Name is required",
      })
      .trim()
      .min(2, {
        message: "Name needs at least 2 letters.",
      }),
    description: z
      .string({
        required_error: "Description is required",
      })
      .min(8, {
        message: "Description needs at least 8 letters.",
      }),
  })
  .refine(
    (_data) => {
      return true;
    },
    { message: "Custom validation failed" }
  );

export interface CategoryValue extends z.infer<typeof categorySchema> {
  // Add any additional properties or overrides for the interface
  slug?: string;
  businessId: string;
}

export default categorySchema;
