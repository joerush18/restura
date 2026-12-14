import React from "react";
import { Utensils } from "lucide-react";

const LoadingPage = () => {
  return (
    <div className="flex h-screen w-screen items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-4">
        <div className="relative flex items-center justify-center h-14 w-14">
          <span className="absolute inset-0 rounded-full border-2 border-border" />
          <span className="absolute inset-0 rounded-full border-2 border-primary border-t-transparent animate-spin" />
          <Utensils className="h-5 w-5 text-primary" />
        </div>
        <p className="text-sm text-muted-foreground">Loading…</p>
      </div>
    </div>
  );
};

export default LoadingPage;
