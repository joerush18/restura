import type { Metadata } from "next";
import { requireAccess } from "@restura/lib/auth/access";
import { businessCan } from "@restura/lib/plans/server";
import UpgradeCard from "@restura/components/dashboard/plan/UpgradeCard";
import DealsView from "@restura/components/dashboard/deals/DealsView";
import { getDealsPage } from "@restura/actions/deals/action";

export const metadata: Metadata = { title: "Deals · Restura" };

export default async function DealsPage({ params }: { params: { restaurantId: string } }) {
  await requireAccess(params.restaurantId, "deals.manage");
  if (!(await businessCan(params.restaurantId, "deals"))) return <UpgradeCard feature="deals" className="mt-10" />;
  return <DealsView businessId={params.restaurantId} initial={await getDealsPage(params.restaurantId)} />;
}
