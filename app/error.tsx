"use client";
import { QuestionMarkCircledIcon } from "@radix-ui/react-icons";
import React from "react";

const ErrorPage = () => {
  return (
    <div className="flex h-screen items-center justify-center">
      <div className="flex flex-col items-center ">
        <QuestionMarkCircledIcon className="h-16 w-16 text-red-400 mb-4" />
        <p className="text-4xl font-semibold text-muted-foreground">
          Oops, Something went wrong !
        </p>
      </div>
    </div>
  );
};

export default ErrorPage;
