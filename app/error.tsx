"use client";
import { Sprout } from "lucide-react";
import React from "react";

const ErrorPage = () => {
  return (
    <div className="flex h-screen items-center justify-center">
      <div className="flex flex-col items-start ">
        <Sprout className="h-8 w-8 text-primary mb-4" />
        <p className="text-2xl font-semibold text-muted-foreground">
          Oops !
          <br />{" "}
          <span className="font-medium text-xl">Something went wrong</span>
        </p>
      </div>
    </div>
  );
};

export default ErrorPage;
