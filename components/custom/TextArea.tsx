import React from "react";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@restura/components/ui/form";
import { UseFormReturn, FieldValues, Path } from "react-hook-form";
import { Textarea } from "@restura/components/ui/textarea";

interface TextAreaProps<T extends FieldValues> {
  form: UseFormReturn<T, any, undefined>;
  name: Path<T>;
  label?: string;
  placeHolder: string;
}

const TextArea = <T extends FieldValues>({
  form,
  name,
  label,
  placeHolder,
}: TextAreaProps<T>) => {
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
            <Textarea placeholder={placeHolder} {...field} className="h-10" />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
};

export default TextArea;
