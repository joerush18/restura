import React from "react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@restura/components/ui/select";

import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@restura/components/ui/form";

interface CustomTypeSelectProps {
  control: any;
  name: string;
  options: { label: string; value: string }[];
  label?: string;
  value: string;
  placeHolder?: string;
}

const CustomTypeSelect = ({
  control,
  name,
  options,
  label,
  value,
  placeHolder,
}: CustomTypeSelectProps) => {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className="flex-1">
          {label && (
            <FormLabel className=" mb-0 text-muted-foreground font-bold">
              {label}
            </FormLabel>
          )}
          <Select onValueChange={field.onChange} defaultValue={value}>
            <FormControl>
              <SelectTrigger>
                <SelectValue placeholder={placeHolder} />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              {options.map((item, index) => (
                <SelectItem
                  key={`type-${item.value}-${index}`}
                  value={item.value}
                >
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FormMessage />
        </FormItem>
      )}
    />
  );
};

export default CustomTypeSelect;
