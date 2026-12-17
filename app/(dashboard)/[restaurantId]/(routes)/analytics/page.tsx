import AnalyticsView from "@restura/components/dashboard/analytics/AnalyticsView";
import { requireAccess } from "@restura/lib/auth/access";
import UpgradeCard from "@restura/components/dashboard/plan/UpgradeCard";
import { businessCan } from "@restura/lib/plans/server";

export default async function AnalyticsPage({ params }: { params: { restaurantId: string } }) {
  await requireAccess(params.restaurantId, "analytics.view");
  if (!(await businessCan(params.restaurantId, "analytics"))) return <UpgradeCard feature="analytics" className="mt-10" />;
  return <AnalyticsView />;
}
