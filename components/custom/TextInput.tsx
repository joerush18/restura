import React from "react";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@restura/components/ui/form";
import { Input } from "@restura/components/ui/input";
import { UseFormReturn, FieldValues, Path } from "react-hook-form";

interface TextInputProps<T extends FieldValues> {
  form: UseFormReturn<T, any, undefined>;
  name: Path<T>;
  label?: string;
  placeHolder: string;
}

const TextInput = <T extends FieldValues>({
  form,
  name,
  label,
  placeHolder,
}: TextInputProps<T>) => {
  return (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem className="flex-1">
          {label && (
            <FormLabel className="mb-1 text-gray-700 font-semibold text-base">
              {label}
            </FormLabel>
          )}
          <FormControl>
            <Input
              placeholder={placeHolder}
              {...field}
              className="rounded-xl bg-gray-50 border border-gray-200 shadow-sm px-4 py-3 text-base focus:ring-2 focus:ring-primary focus:border-primary transition-all duration-200 placeholder:text-gray-400"
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
};

export default TextInput;
