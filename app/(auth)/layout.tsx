import React from "react";
import { CheckCircle2 } from "lucide-react";
import BrandPanel, {
  BrandPanelMobileHeader,
} from "@restura/components/custom/BrandPanel";

const FEATURES = [
  "Orders & table status",
  "Menus, categories & bookings",
  "Reviews & customer insights",
];

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="h-screen w-full flex overflow-hidden">
      <BrandPanel
        title="Run your restaurant, beautifully."
        description="One dashboard for orders, tables, menus, and guests — so you can spend less time managing software and more time running your restaurant."
      >
        <ul className="space-y-3">
          {FEATURES.map((feature) => (
            <li key={feature} className="flex items-center gap-3">
              <CheckCircle2 className="h-5 w-5 text-white/80 shrink-0" />
              <span className="text-sm text-white/90">{feature}</span>
            </li>
          ))}
        </ul>
      </BrandPanel>

      {/* Auth panel */}
      <div className="flex-1 min-w-0 flex flex-col items-center justify-center bg-background px-6 py-12">
        <BrandPanelMobileHeader />
        <div className="w-full max-w-sm flex items-center justify-center">
          {children}
        </div>
      </div>
    </div>
  );
}
