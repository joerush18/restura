import type { Metadata } from "next";
import { requireOwner } from "@restura/lib/auth/owner";
import { redirect } from "next/navigation";
import PlanPage from "@restura/components/dashboard/plan/PlanPage";
import { SettingsSection } from "@restura/components/dashboard/settings/SettingsNav";
import { getBusinessById } from "@restura/services/business.service";

export const metadata: Metadata = { title: "Plan · Restura" };

export default async function PlanSettingsPage({ params }: { params: { restaurantId: string } }) {
  await requireOwner(params.restaurantId);
  const business = await getBusinessById(params.restaurantId);
  if (!business) redirect("/");
  return (
    <SettingsSection title="Plan" hint="What's included, and how to get Pro.">
      <PlanPage businessId={business.id} planUntil={business.planUntil?.toISOString() ?? null} />
    </SettingsSection>
  );
}
