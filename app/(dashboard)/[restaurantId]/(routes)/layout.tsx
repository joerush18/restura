import NavigationSidebar from "@restura/components/dashboard/NavigationSidebar";
import { requireAccess } from "@restura/lib/auth/access";
import Navbar from "@restura/components/dashboard/Navbar";
import { getBusinessById } from "@restura/services/business.service";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SidebarProvider } from "@restura/components/ui/sidebar";
import NextTopLoader from "nextjs-toploader";
import AccentScope from "@restura/components/theme/AccentScope";
import LiveFeedProvider from "@restura/components/dashboard/live/LiveFeedProvider";
import { accentOf, DEFAULT_ACCENT } from "@restura/lib/themes";
import { can } from "@restura/lib/plans/features";
import TimeZoneSync from "@restura/components/dashboard/TimeZoneSync";
import PlanProvider from "@restura/components/dashboard/plan/PlanProvider";
import PlanBanner from "@restura/components/dashboard/plan/PlanBanner";
import AccessProvider from "@restura/components/dashboard/team/AccessProvider";

export const metadata: Metadata = {
  title: "Restura",
  description: "A restaurant management system",
};

export default async function RootLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: { restaurantId: string };
}) {
  const me = await requireAccess(params.restaurantId);
  const business = await getBusinessById(params.restaurantId);

  if (!business) {
    redirect("/");
  }

  return (
    <AccentScope initial={can(business, "themes", new Date()) ? accentOf(business.dashboardTheme) : DEFAULT_ACCENT}>
      <PlanProvider plan={business.plan} planUntil={business.planUntil?.toISOString() ?? null}>
      <AccessProvider access={{ kind: me.kind, memberId: me.memberId, name: me.name, role: me.role, roleName: me.roleName, permissions: me.permissions }}>
      <LiveFeedProvider businessId={business.id} enabled={me.permissions.includes("orders.view")}>
        {me.permissions.includes("settings.manage") && <TimeZoneSync businessId={business.id} saved={business.timeZone ?? null} />}
<SidebarProvider>
        {/* Sidebar */}
        <NextTopLoader
          showSpinner={false}
          shadow={false}
          color="hsl(var(--primary))"
        />
        <NavigationSidebar business={business} />
        <main className="relative flex h-screen w-full flex-col overflow-auto bg-background">
          <Navbar />
          <div className="mx-auto w-full max-w-[1600px] px-4 pb-10 pt-24 md:px-6 lg:px-8">
            <PlanBanner />
            {children}
          </div>
        </main>
      </SidebarProvider>
</LiveFeedProvider>
      </AccessProvider>
      </PlanProvider>
    </AccentScope>
  );
}
