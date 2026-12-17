import type { Metadata } from "next";
import { requireAccess } from "@restura/lib/auth/access";
import { getEmailSettings } from "@restura/actions/email/action";
import EmailSettings from "@restura/components/dashboard/settings/EmailSettings";
import { SettingsSection } from "@restura/components/dashboard/settings/SettingsNav";

export const metadata: Metadata = { title: "Emails · Restura" };
export const dynamic = "force-dynamic";

export default async function EmailsPage({ params }: { params: { restaurantId: string } }) {
  await requireAccess(params.restaurantId, "settings.manage");
  const initial = await getEmailSettings(params.restaurantId);
  return (
    <SettingsSection title="Emails" hint="Sent automatically to guests. Replies go to your restaurant email.">
      <EmailSettings businessId={params.restaurantId} initial={initial} />
    </SettingsSection>
  );
}
