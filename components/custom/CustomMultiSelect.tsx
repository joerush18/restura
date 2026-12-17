"use client";

import React from "react";
import {
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@restura/components/ui/form";
import { MultiSelect } from "@restura/components/ui/multi-select";
import { Control, FieldValues, Path } from "react-hook-form";

interface CustomMultiSelectProps<T extends FieldValues> {
  control: Control<T>;
  name: Path<T>;
  options: { label: string; value: string }[];
  label?: string;
  placeHolder?: string;
}

const CustomMultiSelect = <T extends FieldValues>({
  control,
  name,
  label,
  options,
}: CustomMultiSelectProps<T>) => {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel className="text-muted-foreground font-bold">
            {label}
          </FormLabel>
          <MultiSelect
            selected={field.value}
            options={options}
            onChange={field.onChange}
            className="w-full max-w-[600px]"
            placeholder="Select menu categories"
          />
          <FormMessage />
        </FormItem>
      )}
    />
  );
};

export default CustomMultiSelect;
