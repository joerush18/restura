"use client";

import React from "react";
import {
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@restura/components/ui/form";
import { MultiSelect } from "@restura/components/ui/multi-select";

interface CustomMultiSelectProps {
  control: any;
  name: string;
  options: { label: string; value: string }[];
  label?: string;
  placeHolder?: string;
}

const CustomMultiSelect = ({
  control,
  name,
  label,
  options,
}: CustomMultiSelectProps) => {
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
            {...field}
            className="w-[600px]"
            placeholder="Select menu categories"
          />
          <FormMessage />
        </FormItem>
      )}
    />
  );
};

export default CustomMultiSelect;
