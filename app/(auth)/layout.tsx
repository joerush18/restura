import React from "react";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className=" h-screen bg-gradient-to-br from-restura-300 via-white/10  to-restura-300">
      <div className="flex h-full items-center justify-center">{children}</div>
    </div>
  );
}
