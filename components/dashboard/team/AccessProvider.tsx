"use client";

import { createContext, useContext } from "react";
import type { Access, Permission } from "@restura/lib/team/permissions";

type ClientAccess = Omit<Access, "userId">;

const Ctx = createContext<ClientAccess | null>(null);

/** Who is using the dashboard, for hiding what their role can't use. The server still checks every action. */
export default function AccessProvider({ access, children }: { access: ClientAccess; children: React.ReactNode }) {
  return <Ctx.Provider value={access}>{children}</Ctx.Provider>;
}

export function useAccess() {
  const a = useContext(Ctx);
  if (!a) throw new Error("useAccess must be used inside AccessProvider");
  return { ...a, owner: a.kind === "owner", has: (p: Permission) => a.permissions.includes(p) };
}
