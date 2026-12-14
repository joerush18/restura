import NavigationSidebar from "@restura/components/dashboard/NavigationSidebar";
import Navbar from "@restura/components/dashboard/Navbar";
import { getBusinessById } from "@restura/services/business.service";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SidebarProvider } from "@restura/components/ui/sidebar";
import NextTopLoader from "nextjs-toploader";
import AccentScope from "@restura/components/theme/AccentScope";
import LiveFeedProvider from "@restura/components/dashboard/live/LiveFeedProvider";
import { accentOf } from "@restura/lib/themes";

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
  const business = await getBusinessById(params.restaurantId);

  if (!business) {
    redirect("/");
  }

  return (
    <AccentScope initial={accentOf(business.dashboardTheme)}>
      <LiveFeedProvider businessId={business.id}>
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
            {children}
          </div>
        </main>
      </SidebarProvider>
</LiveFeedProvider>
    </AccentScope>
  );
}
