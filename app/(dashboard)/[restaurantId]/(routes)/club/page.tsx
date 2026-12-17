import type { Metadata } from "next";
import { requireAccess } from "@restura/lib/auth/access";
import { businessCan } from "@restura/lib/plans/server";
import UpgradeCard from "@restura/components/dashboard/plan/UpgradeCard";
import ClubView from "@restura/components/dashboard/club/ClubView";
import { getClubPage } from "@restura/actions/club/action";

export const metadata: Metadata = { title: "Club · Restura" };

export default async function ClubPage({ params }: { params: { restaurantId: string } }) {
  await requireAccess(params.restaurantId, "deals.manage");
  if (!(await businessCan(params.restaurantId, "club"))) return <UpgradeCard feature="club" className="mt-10" />;
  return <ClubView businessId={params.restaurantId} initial={await getClubPage(params.restaurantId)} />;
}
