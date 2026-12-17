import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireAccess } from "@restura/lib/auth/access";
import prismadb from "@restura/lib/prismadb";
import { aiEnabled } from "@restura/lib/ai/provider";
import AssistantSetting from "@restura/components/dashboard/settings/AssistantSetting";
import { SettingsSection } from "@restura/components/dashboard/settings/SettingsNav";

export const metadata: Metadata = { title: "Guest assistant · Restura" };
export const dynamic = "force-dynamic";

export default async function AssistantPage({ params }: { params: { restaurantId: string } }) {
  await requireAccess(params.restaurantId, "settings.manage");
  const b = await prismadb.business.findUnique({ where: { id: params.restaurantId }, select: { aiChatOn: true } });
  if (!b) redirect("/");
  return (
    <SettingsSection title="Guest assistant" hint="A chat on your website that suggests dishes and fills the basket.">
      <AssistantSetting businessId={params.restaurantId} initialOn={b.aiChatOn} ready={aiEnabled()} />
    </SettingsSection>
  );
}
