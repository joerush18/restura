import type { Metadata } from "next";
import { requireAccess } from "@restura/lib/auth/access";
import { redirect } from "next/navigation";
import { SettingsSection } from "@restura/components/dashboard/settings/SettingsNav";
import AppearanceSettings from "@restura/components/dashboard/settings/AppearanceSettings";
import { getBusinessById } from "@restura/services/business.service";
import { paletteOf } from "@restura/lib/themes";
import { fontDisplay } from "@restura/app/fonts/display";

export const metadata: Metadata = { title: "Appearance · Restura" };

export default async function AppearancePage({ params }: { params: { restaurantId: string } }) {
  await requireAccess(params.restaurantId, "settings.manage");
  const business = await getBusinessById(params.restaurantId);
  if (!business) redirect("/");

  return (
    <div className={fontDisplay.variable}>
      <SettingsSection
        title="Appearance"
        hint="Colours for your dashboard and your public website. Every theme is checked for readable contrast."
      >
        <AppearanceSettings
          businessId={business.id}
          businessName={business.name || "Your restaurant"}
          initialPalette={paletteOf(business.storefrontTheme)}
        />
      </SettingsSection>
    </div>
  );
}
