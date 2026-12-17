import type { Metadata } from "next";
import { requireAccess } from "@restura/lib/auth/access";
import { redirect } from "next/navigation";
import { getBusinessForProfile } from "@restura/services/business.service";
import AvailabilityForm from "@restura/components/dashboard/profile/AvailabilityForm";
import { SettingsSection } from "@restura/components/dashboard/settings/SettingsNav";
import type { IBusiness } from "@restura/types";

export const metadata: Metadata = { title: "Opening hours · Restura" };

export default async function HoursPage({ params }: { params: { restaurantId: string } }) {
  await requireAccess(params.restaurantId, "settings.manage");
  const business = await getBusinessForProfile(params.restaurantId);
  if (!business) redirect("/");
  return (
    <SettingsSection title="Opening hours" hint="Shown on your public page. Guests can only book a table inside these hours.">
      <AvailabilityForm business={business as IBusiness} />
    </SettingsSection>
  );
}
