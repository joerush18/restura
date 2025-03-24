import NavigationSidebar from "@restura/components/dashboard/NavigationSidebar";
import Navbar from "@restura/components/dashboard/Navbar";
import prismadb from "@restura/lib/prismadb";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SidebarProvider } from "@restura/components/ui/sidebar";
import NextTopLoader from "nextjs-toploader";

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
  const business = await prismadb.business.findFirst({
    where: {
      id: params.restaurantId,
    },
  });

  if (!business) {
    redirect("/");
  }

  return (
    <SidebarProvider>
      {/* Sidebar */}
      <NextTopLoader
        showSpinner={false}
        shadow={false}
        color="hsl(var(--primary))"
      />
      <NavigationSidebar business={business} />
      <main className="flex flex-col h-screen w-full pb-4 overflow-auto bg-background relative">
        <div className="px-4 pt-20 relative">
          <Navbar />
          {children}
        </div>
      </main>
    </SidebarProvider>
  );
}
