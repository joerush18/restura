import type { Metadata } from "next";
import { requireOwner } from "@restura/lib/auth/owner";
import { redirect } from "next/navigation";
import PlanPage from "@restura/components/dashboard/plan/PlanPage";
import { SettingsSection } from "@restura/components/dashboard/settings/SettingsNav";
import { getBusinessById } from "@restura/services/business.service";
import { planOf } from "@restura/lib/plans/features";
import { aiUsageLine } from "@restura/lib/ai/allowance";
import { aiStanding, chatsThisMonth } from "@restura/lib/ai/usage";
import { chatUsageLine } from "@restura/lib/ai/chat/rules";
import { aiEnabled } from "@restura/lib/ai/provider";

export const metadata: Metadata = { title: "Plan · Restura" };

export default async function PlanSettingsPage({ params }: { params: { restaurantId: string } }) {
  await requireOwner(params.restaurantId);
  const business = await getBusinessById(params.restaurantId);
  if (!business) redirect("/");
  const now = new Date();
  const tier = planOf(business, now);
  const aiLines = aiEnabled()
    ? [aiUsageLine({ tier, ...(await aiStanding(business.id, now)) }, now), ...(tier !== "FREE" ? [chatUsageLine((await chatsThisMonth(business.id, now)).messages, now)] : [])]
    : [];
  return (
    <SettingsSection title="Plan" hint="What's included, and how to get Pro.">
      <PlanPage businessId={business.id} planUntil={business.planUntil?.toISOString() ?? null} aiLines={aiLines} />
    </SettingsSection>
  );
}
