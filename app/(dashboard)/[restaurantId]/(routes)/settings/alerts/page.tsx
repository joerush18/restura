import type { Metadata } from "next";
import SoundSettingsForm from "@restura/components/dashboard/profile/SoundSettingsForm";
import { SettingsSection } from "@restura/components/dashboard/settings/SettingsNav";

export const metadata: Metadata = { title: "Alerts & sounds · Restura" };

export default function AlertsPage() {
  return (
    <SettingsSection title="Alerts & sounds" hint="How new orders and bookings get your attention. Saved on this device only.">
      <SoundSettingsForm />
    </SettingsSection>
  );
}
