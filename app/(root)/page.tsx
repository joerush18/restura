import { RegisterCard } from "@restura/components/custom/RegisterCard";
import React from "react";

const RootPage = () => {
  return (
    <main className=" h-screen bg-gradient-to-r from-pink-300 via-purple-300 to-indigo-400">
      <div className="flex h-full items-center justify-center">
        <RegisterCard />
      </div>
    </main>
  );
};

export default RootPage;
