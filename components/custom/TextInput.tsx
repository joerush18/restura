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
import { cn } from "@restura/lib/utils";

interface TextInputProps<T extends FieldValues> {
  form: UseFormReturn<T, any, any>;
  name: Path<T>;
  label?: string;
  placeHolder: string;
  icon?: React.ReactNode;
}

const TextInput = <T extends FieldValues>({
  form,
  name,
  label,
  placeHolder,
  icon,
}: TextInputProps<T>) => {
  return (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem className="flex-1">
          {label && (
            <FormLabel className="mb-1 text-foreground font-semibold text-base">
              {label}
            </FormLabel>
          )}
          <FormControl>
            <div className="relative">
              {icon && (
                <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none">
                  {icon}
                </div>
              )}
              <Input
                placeholder={placeHolder}
                {...field}
                className={cn(icon && "pl-10")}
              />
            </div>
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
};

export default TextInput;
