import React from "react";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className=" h-screen bg-gradient-to-r from-pink-300 via-purple-300 to-indigo-400">
      <div className="flex h-full items-center justify-center">{children}</div>
    </div>
  );
}
