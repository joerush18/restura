"use client";

import React, { createContext, useContext, useState } from "react";
import type { DashboardAccent } from "@restura/lib/themes";
import BodyAttribute from "./BodyAttribute";

const AccentContext = createContext<{
  accent: DashboardAccent;
  setAccent: (a: DashboardAccent) => void;
} | null>(null);

/** Applies the dashboard accent and lets the settings page preview a change instantly. */
export default function AccentScope({
  initial,
  children,
}: {
  initial: DashboardAccent;
  children: React.ReactNode;
}) {
  const [accent, setAccent] = useState(initial);
  return (
    <AccentContext.Provider value={{ accent, setAccent }}>
      <BodyAttribute name="data-accent" value={accent} />
      {/* display: contents keeps layout untouched; CSS variables still inherit through it */}
      <div data-accent={accent} className="contents">
        {children}
      </div>
    </AccentContext.Provider>
  );
}

export function useAccent() {
  const ctx = useContext(AccentContext);
  if (!ctx) throw new Error("useAccent must be used inside AccentScope");
  return ctx;
}
