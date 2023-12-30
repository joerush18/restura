import { Loader } from "lucide-react";
import React from "react";

const LoadingPage = () => {
  return (
    <div className="flex h-screen items-center justify-center">
      <Loader className="ml-3 animate-spin h-16 w-16 text-primary" />
    </div>
  );
};

export default LoadingPage;
