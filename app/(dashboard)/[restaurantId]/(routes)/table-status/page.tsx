import FloorPlan from "@restura/components/dashboard/floor/FloorPlan";
import { requireAccess } from "@restura/lib/auth/access";
import UpgradeCard from "@restura/components/dashboard/plan/UpgradeCard";
import { businessCan } from "@restura/lib/plans/server";

export default async function FloorPlanPage({ params, searchParams }: { params: { restaurantId: string }; searchParams?: { table?: string } }) {
  await requireAccess(params.restaurantId, "floor.view");
  if (!(await businessCan(params.restaurantId, "floor"))) return <UpgradeCard feature="floor" className="mt-10" />;
  return <FloorPlan restaurantId={params.restaurantId} openTable={typeof searchParams?.table === "string" ? searchParams.table : null} />;
}
