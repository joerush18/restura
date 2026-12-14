import React from "react";
import { Utensils } from "lucide-react";
import { cn } from "@restura/lib/utils";

interface BrandPanelProps {
  title: string;
  description: string;
  children?: React.ReactNode;
  widthClassName?: string;
}

/**
 * Fixed brand-green split-screen panel used by auth and onboarding flows.
 * Intentionally theme-independent (always dark green + white text) — a
 * brand statement, not a themed surface.
 */
export default function BrandPanel({
  title,
  description,
  children,
  widthClassName,
}: BrandPanelProps) {
  return (
    <div
      className={cn(
        "hidden lg:flex relative overflow-hidden bg-[#0B1220] text-white flex-col justify-between p-12",
        widthClassName ?? "lg:w-[45%] xl:w-2/5",
      )}
    >
      <div className="absolute inset-0 opacity-[0.07]">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.4'%3E%3Ccircle cx='30' cy='30' r='2'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
          }}
        />
      </div>
      <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-emerald-500/25 blur-3xl" />
      <div className="absolute -bottom-32 -left-16 w-80 h-80 rounded-full bg-orange-500/15 blur-3xl" />

      <div className="relative z-10 flex items-center gap-2.5">
        <div className="h-9 w-9 rounded-xl bg-emerald-600 flex items-center justify-center">
          <Utensils className="h-5 w-5" aria-hidden />
        </div>
        <span className="text-lg font-extrabold tracking-tight">Restura</span>
      </div>

      <div className="relative z-10 space-y-8 max-w-md">
        <h1 className="text-4xl font-bold leading-tight tracking-tight">
          {title}
        </h1>
        <p className="text-white/75 text-base leading-relaxed">
          {description}
        </p>
        {children}
      </div>

      <p className="relative z-10 text-xs text-white/50">
        © {new Date().getFullYear()} Restura. All rights reserved.
      </p>
    </div>
  );
}

export function BrandPanelMobileHeader() {
  return (
    <div className="lg:hidden flex items-center gap-2.5 mb-8">
      <div className="h-9 w-9 rounded-xl bg-primary flex items-center justify-center">
        <Utensils className="h-5 w-5 text-primary-foreground" aria-hidden />
      </div>
      <span className="text-lg font-bold tracking-tight text-foreground">
        Restura
      </span>
    </div>
  );
}
