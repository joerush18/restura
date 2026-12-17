import type { Metadata } from "next";
import { requireAccess } from "@restura/lib/auth/access";
import { getTeam } from "@restura/actions/team/action";
import { SettingsSection } from "@restura/components/dashboard/settings/SettingsNav";
import TeamView from "@restura/components/dashboard/team/TeamView";

export const metadata: Metadata = { title: "Team · Restura" };

export default async function TeamPage({ params }: { params: { restaurantId: string } }) {
  await requireAccess(params.restaurantId, "team.manage");
  const team = await getTeam(params.restaurantId);
  return (
    <SettingsSection title="Team" hint="Each person signs in with their own email and sees only what their role allows.">
      <TeamView businessId={params.restaurantId} initial={team} />
    </SettingsSection>
  );
}
