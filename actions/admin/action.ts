"use server";

import { auth } from "@clerk/nextjs";
import prismadb from "@restura/lib/prismadb";

/** Restura team only: Clerk user ids listed in ADMIN_USER_IDS (comma-separated). */
export async function isAdmin(): Promise<boolean> {
  const { userId } = auth();
  const ids = (process.env.ADMIN_USER_IDS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  return !!userId && ids.includes(userId);
}

export type AdminRow = {
  id: string;
  name: string | null;
  email: string;
  plan: "FREE" | "PRO";
  planUntil: string | null;
  planNote: string | null;
  createdAt: string;
  /** What AI cost this restaurant this calendar month (UTC), in millionths of a dollar. */
  aiCostMicros: number;
};

export async function listPlans(): Promise<AdminRow[]> {
  if (!(await isAdmin())) throw new Error("Not allowed");
  const rows = await prismadb.business.findMany({
    select: { id: true, name: true, email: true, plan: true, planUntil: true, planNote: true, createdAt: true },
    orderBy: { createdAt: "desc" },
  });
  const now = new Date();
  const ai = await prismadb.aiUsage.groupBy({
    by: ["businessId"],
    where: { createdAt: { gte: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)) } },
    _sum: { costMicros: true },
  });
  const cost = new Map(ai.map((a) => [a.businessId, a._sum.costMicros ?? 0]));
  return rows.map((r) => ({ ...r, planUntil: r.planUntil?.toISOString() ?? null, createdAt: r.createdAt.toISOString(), aiCostMicros: cost.get(r.id) ?? 0 }));
}

export async function setPlan(id: string, input: { plan: string; planUntil: string | null; planNote: string | null }) {
  if (!(await isAdmin())) throw new Error("Not allowed");
  if (input.plan !== "FREE" && input.plan !== "PRO") throw new Error("Bad plan");
  let planUntil: Date | null = null;
  if (input.planUntil) {
    planUntil = new Date(input.planUntil);
    if (Number.isNaN(planUntil.getTime())) throw new Error("Bad date");
  }
  const planNote = input.planNote?.trim().slice(0, 500) || null;
  await prismadb.business.update({ where: { id }, data: { plan: input.plan, planUntil, planNote } });
  return { ok: true };
}
