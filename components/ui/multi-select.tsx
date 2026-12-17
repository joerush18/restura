"use client";

import * as React from "react";
import { cn } from "@restura/lib/utils";

import { Check, X, ChevronsUpDown } from "lucide-react";
import { Button } from "@restura/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
} from "@restura/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@restura/components/ui/popover";
import { Badge } from "@restura/components/ui/badge";

export type OptionType = {
  label: string;
  value: string;
};

interface MultiSelectProps {
  options: OptionType[];
  selected: string[];
  onChange: React.Dispatch<React.SetStateAction<string[]>>;
  className?: string;
  placeholder: string;
}

function MultiSelect({
  options,
  selected,
  onChange,
  className,
  placeholder,
  ...props
}: MultiSelectProps) {
  const [open, setOpen] = React.useState(false);

  const handleUnselect = (item: string) => {
    onChange(selected.filter((i) => i !== item));
  };

  return (
    <Popover open={open} onOpenChange={setOpen} {...props}>
      <PopoverTrigger asChild className="hover:bg-slate-50/50">
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn(
            `w-full justify-between text-muted-foreground`,
            selected?.length > 1 ? "h-full" : "h-10"
          )}
          onClick={() => setOpen(!open)}
        >
          {!selected.length ? (
            placeholder
          ) : (
            <div className="flex gap-1 flex-wrap">
              {selected?.map((item) => {
                let mappedValue;
                for (const o of options) {
                  if (o.value === item) {
                    mappedValue = o.label;
                  }
                }
                return (
                  <Badge variant="secondary" key={item} className="mr-1 mb-1">
                    {mappedValue}
                    {/* A span, not a button: it sits inside the picker's own button. */}
                    <span
                      role="button"
                      tabIndex={0}
                      aria-label={`Remove ${mappedValue}`}
                      className="ml-1 rounded-full outline-none ring-offset-background focus:ring-2 focus:ring-ring focus:ring-offset-2"
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          e.stopPropagation();
                          handleUnselect(item);
                        }
                      }}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleUnselect(item);
                      }}
                    >
                      <X className="h-3 w-3 text-muted-foreground hover:text-foreground" />
                    </span>
                  </Badge>
                );
              })}
            </div>
          )}

          <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-full p-0">
        <Command className={className}>
          <CommandInput placeholder="Search ..." />
          <CommandEmpty>No item found.</CommandEmpty>
          <CommandGroup className="max-h-64 overflow-auto">
            {options.map((option) => (
              <CommandItem
                key={option.value}
                onSelect={() => {
                  onChange(
                    selected?.includes(option.value)
                      ? selected?.filter((item) => item !== option.value)
                      : [...selected, option.value]
                  );
                  setOpen(true);
                }}
              >
                <Check
                  className={cn(
                    "mr-2 h-4 w-4",
                    selected?.includes(option.value)
                      ? "opacity-100"
                      : "opacity-0"
                  )}
                />
                {option.label}
              </CommandItem>
            ))}
          </CommandGroup>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

export { MultiSelect };
