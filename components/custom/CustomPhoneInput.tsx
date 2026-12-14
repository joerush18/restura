"use client";

import React from "react";
import { UseFormSetValue } from "react-hook-form";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@restura/components/ui/select";
import { Input } from "@restura/components/ui/input";
import { Countries, isoToFlagEmoji } from "@restura/data/countries";

interface CustomPhoneInputProps {
  placeHolder: string;
  value: string;
  country?: string;
  setValue: UseFormSetValue<any>;
  error?: string;
}

const DEFAULT_ISO2 = "US";

const findCountry = (iso2?: string) =>
  Countries.find((c) => c.iso2 === iso2?.toUpperCase()) ??
  Countries.find((c) => c.iso2 === DEFAULT_ISO2)!;

const splitPhone = (rawPhone: string, iso2?: string) => {
  const digits = (rawPhone ?? "").replace(/\D/g, "");
  const { dialCode } = findCountry(iso2);
  const national = digits.startsWith(dialCode)
    ? digits.slice(dialCode.length)
    : digits;
  return national;
};

export const CustomPhoneInput = ({
  placeHolder,
  setValue,
  error,
  value,
  country,
}: CustomPhoneInputProps) => {
  const [selectedIso2, setSelectedIso2] = React.useState(
    () => findCountry(country).iso2,
  );
  const [nationalNumber, setNationalNumber] = React.useState(() =>
    splitPhone(value, country),
  );

  const selected = findCountry(selectedIso2);

  const emit = (iso2: string, national: string) => {
    const { dialCode } = findCountry(iso2);
    setValue("phone", `+${dialCode}${national}`, {
      shouldValidate: true,
      shouldDirty: true,
    });
    setValue("country", iso2, { shouldValidate: true, shouldDirty: true });
  };

  return (
    <div className="bg-transparent">
      <p className="text-sm mb-2 mt-2 text-muted-foreground font-bold">
        {placeHolder}
      </p>
      <div className="flex gap-2">
        <Select
          value={selectedIso2}
          onValueChange={(iso2) => {
            setSelectedIso2(iso2);
            emit(iso2, nationalNumber);
          }}
        >
          <SelectTrigger className="w-[120px] shrink-0">
            <SelectValue>
              {isoToFlagEmoji(selected.iso2)} +{selected.dialCode}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {Countries.map((c) => (
              <SelectItem key={c.iso2} value={c.iso2}>
                {isoToFlagEmoji(c.iso2)} {c.name} (+{c.dialCode})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          type="tel"
          inputMode="numeric"
          placeholder="2025551234"
          value={nationalNumber}
          onChange={(e) => {
            const digits = e.target.value.replace(/\D/g, "");
            setNationalNumber(digits);
            emit(selectedIso2, digits);
          }}
          className="flex-1"
        />
      </div>
      {error && <p className="text-destructive text-sm mt-2">{error}</p>}
    </div>
  );
};
