"use client";

import React, { createContext, useContext, useMemo } from "react";
import { can as canUse, daysLeft as left, planOf, type FeatureId, type Tier } from "@restura/lib/plans/features";

type PlanState = { tier: Tier; can: (f: FeatureId) => boolean; daysLeft: number | null; hasEndDate: boolean };

const PlanContext = createContext<PlanState>({ tier: "PRO", can: () => true, daysLeft: null, hasEndDate: false });

/** The restaurant's plan for the dashboard. The server still checks every Pro action itself. */
export default function PlanProvider({
  plan,
  planUntil,
  children,
}: {
  plan: string;
  planUntil: string | null;
  children: React.ReactNode;
}) {
  const value = useMemo(() => {
    const fields = { plan, planUntil: planUntil ? new Date(planUntil) : null };
    const now = new Date();
    return {
      tier: planOf(fields, now),
      can: (f: FeatureId) => canUse(fields, f, now),
      daysLeft: left(fields, now),
      hasEndDate: !!planUntil,
    };
  }, [plan, planUntil]);
  return <PlanContext.Provider value={value}>{children}</PlanContext.Provider>;
}

export const usePlan = () => useContext(PlanContext);
