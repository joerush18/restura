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
            <FormLabel className=" mb-0 text-muted-foreground font-bold">
              {label}
            </FormLabel>
          )}
          <FormControl>
            <Input placeholder={placeHolder} {...field} />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
};

export default TextInput;
