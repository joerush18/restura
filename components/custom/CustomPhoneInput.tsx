import { IProfileValue } from "@restura/lib/schema/ProfileSchema";
import React from "react";
import { UseFormSetValue } from "react-hook-form";

import PhoneInput, { CountryData } from "react-phone-input-2";
import "react-phone-input-2/lib/style.css";

interface CustomPhoneInputProps {
  placeHolder: string;
  value: string;
  setValue: UseFormSetValue<any>;
  error?: string;
}

export const CustomPhoneInput = ({
  placeHolder,
  setValue,
  error,
  value,
}: CustomPhoneInputProps) => {
  return (
    <div className="bg-transparent">
      <p className="text-sm mb-2 mt-2 text-muted-foreground font-bold">
        {placeHolder}
      </p>
      <PhoneInput
        containerStyle={{
          width: "100%",
          borderColor: "#E4E4E7",
          marginBottom: "8px",
          backgroundColor: "tranparent",
        }}
        value={value}
        inputStyle={{
          width: "100%",
          borderColor: "#E4E4E7",
          backgroundColor: "tranparent",
        }}
        country={"us"}
        onChange={(phone, country: CountryData) => {
          setValue("phone", phone);
          setValue("country", country?.countryCode ?? "");
        }}
      />
      {error && <p className="text-red-500 text-sm mb-2">{error}</p>}
    </div>
  );
};
