import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Heading from "@restura/components/custom/Heading";
import AppearanceSettings from "@restura/components/dashboard/settings/AppearanceSettings";
import { getBusinessById } from "@restura/services/business.service";
import { paletteOf } from "@restura/lib/themes";
import { fontDisplay } from "@restura/app/fonts/display";

export const metadata: Metadata = { title: "Appearance · Restura" };

export default async function AppearancePage({ params }: { params: { restaurantId: string } }) {
  const business = await getBusinessById(params.restaurantId);
  if (!business) redirect("/");

  return (
    <div className={`space-y-8 ${fontDisplay.variable}`}>
      <Heading
        title="Appearance"
        subtitle="Choose colours for your dashboard and your public website. Every theme is checked for readable contrast."
      />
      <AppearanceSettings
        businessId={business.id}
        businessName={business.name || "Your restaurant"}
        initialPalette={paletteOf(business.storefrontTheme)}
      />
    </div>
  );
}
