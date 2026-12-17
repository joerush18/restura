import prismadb from "@restura/lib/prismadb";
import { can, type FeatureId } from "@restura/lib/plans/features";

export class PlanError extends Error {
  constructor() {
    super("This is a Pro feature. Upgrade to keep using it.");
    this.name = "PlanError";
  }
}

export async function businessCan(businessId: string, feature: FeatureId): Promise<boolean> {
  const b = await prismadb.business.findUnique({ where: { id: businessId }, select: { plan: true, planUntil: true } });
  return !!b && can(b, feature, new Date());
}

/** Call after the owner check in every action that reads or changes Pro data. */
export async function requireFeature(businessId: string, feature: FeatureId): Promise<void> {
  if (!(await businessCan(businessId, feature))) throw new PlanError();
}
