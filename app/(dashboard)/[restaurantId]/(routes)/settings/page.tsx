import type { Metadata } from "next";
import { requireAccess } from "@restura/lib/auth/access";
import { redirect } from "next/navigation";
import { getBusinessForProfile } from "@restura/services/business.service";
import RestaurantInfoForm from "@restura/components/dashboard/profile/RestaurantInfoForm";
import { SettingsSection } from "@restura/components/dashboard/settings/SettingsNav";
import DineInPaymentSetting from "@restura/components/dashboard/settings/DineInPaymentSetting";
import { getDineInPayment } from "@restura/actions/bills/action";
import type { IBusiness } from "@restura/types";

export const metadata: Metadata = { title: "Restaurant details · Restura" };

export default async function RestaurantDetailsPage({ params }: { params: { restaurantId: string } }) {
  await requireAccess(params.restaurantId, "settings.manage");
  const business = await getBusinessForProfile(params.restaurantId);
  if (!business) redirect("/");
  return (
    <SettingsSection title="Restaurant details" hint="Shown to guests on your public page, receipts and booking confirmations.">
      <div className="space-y-10">
        <RestaurantInfoForm business={business as IBusiness} />
        <DineInPaymentSetting businessId={params.restaurantId} initial={await getDineInPayment(params.restaurantId)} />
      </div>
    </SettingsSection>
  );
}
