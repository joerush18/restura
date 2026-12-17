import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { paymentsEnabled } from "@restura/lib/payments/enabled";
import { requireOwner } from "@restura/lib/auth/owner";
import { getPaymentSettings } from "@restura/actions/payments/action";
import PaymentSettings from "@restura/components/dashboard/settings/PaymentSettings";
import { SettingsSection } from "@restura/components/dashboard/settings/SettingsNav";

export const metadata: Metadata = { title: "Payments · Restura" };
export const dynamic = "force-dynamic";

export default async function PaymentsPage({ params }: { params: { restaurantId: string } }) {
  if (!paymentsEnabled()) notFound(); // payments switched off for now
  await requireOwner(params.restaurantId);
  const initial = await getPaymentSettings(params.restaurantId);
  return (
    <SettingsSection title="Payments" hint="Guests pay you directly through your own Stripe account. Restura takes nothing from your orders.">
      <PaymentSettings businessId={params.restaurantId} initial={initial!} />
    </SettingsSection>
  );
}
