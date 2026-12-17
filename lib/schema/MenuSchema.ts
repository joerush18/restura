import * as z from "zod";

const MenuSchema = z.object({
  title: z.string({
    required_error: "Menu is required",
  }),
  description: z
    .string({
      required_error: "Menu is required",
    })
    .min(8, "Description should be more than 8 characters"),
  price: z
    .string({
      required_error: "Price is required",
    })
    .min(1, "Price is required"),
  categories: z
    .array(z.string(), {
      required_error: "Category is required",
    })
    .min(1, "Category is required"),
  // Optional: the storefront shows dishes without photos fine.
  image: z.string().refine((v) => v === "" || v.length >= 8, "Image is invalid"),
});

export interface IMenuValue extends z.infer<typeof MenuSchema> {
  // Add any additional properties or overrides for the interface
  businessId: string;
  slug: string;
}

export default MenuSchema;
