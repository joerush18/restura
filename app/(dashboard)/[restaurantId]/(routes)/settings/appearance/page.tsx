import type { Metadata } from "next";
import { requireAccess } from "@restura/lib/auth/access";
import { redirect } from "next/navigation";
import { SettingsSection } from "@restura/components/dashboard/settings/SettingsNav";
import AppearanceSettings from "@restura/components/dashboard/settings/AppearanceSettings";
import { getBusinessById } from "@restura/services/business.service";
import { paletteOf } from "@restura/lib/themes";
import { fontDisplay } from "@restura/app/fonts/display";
import { templateFontClass } from "@restura/app/fonts/templates";
import { sectionsOf, STOREFRONT_TEMPLATES, TEMPLATE_COLOURS, templateOf } from "@restura/lib/storefront/templates";

export const metadata: Metadata = { title: "Appearance · Restura" };

export default async function AppearancePage({ params }: { params: { restaurantId: string } }) {
  await requireAccess(params.restaurantId, "settings.manage");
  const business = await getBusinessById(params.restaurantId);
  if (!business) redirect("/");

  return (
    <div className={[fontDisplay.variable, ...STOREFRONT_TEMPLATES.map((t) => templateFontClass(t.id))].join(" ")}>
      <SettingsSection
        title="Appearance"
        hint="Your dashboard colours, and the template, colours and front page of your public website. Every palette is checked for readable contrast."
      >
        <AppearanceSettings
          businessId={business.id}
          businessName={business.name || "Your restaurant"}
          initialPalette={business.storefrontTheme === TEMPLATE_COLOURS ? TEMPLATE_COLOURS : paletteOf(business.storefrontTheme)}
          initialTemplate={templateOf(business.storefrontTemplate)}
          initialHeadline={business.storefrontHeadline ?? ""}
          initialHero={business.storefrontHero ?? ""}
          initialSections={sectionsOf(business.storefrontSections)}
        />
      </SettingsSection>
    </div>
  );
}
