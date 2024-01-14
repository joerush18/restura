import NavigationSidebar from "@restura/components/dashboard/NavigationSidebar";
import Navbar from "@restura/components/dashboard/Navbar";
import prismadb from "@restura/lib/prismadb";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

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
    <div className="h-full">
      <Navbar business={business} />
      <div className="h-[90vh]">
        {/* Sidebar */}
        <div className="hidden md:flex h-full w-[210px] border-r-[1px] z-30 flex-col fixed b-0 top-16 ">
          <NavigationSidebar businessId={business.id} />
        </div>
        <main className="md:pl-[236px] pl-4 py-4 pr-4 h-full overflow-y-auto ">
          {children}
        </main>
      </div>
    </div>
  );
}
