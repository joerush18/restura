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
    <div className="h-[100vh]">
      {/* Sidebar */}
      <div className="hidden md:flex h-full w-[210px] z-30 flex-col fixed b-0 t-0  bg-white">
        <NavigationSidebar business={business} />
      </div>
      <main className="h-full">
        <Navbar />
        <div className="pl-4 py-4 pr-4 md:pl-[236px] h-[calc(100vh-4rem)] overflow-y-auto bg-slate-50 rounded-md">
          {children}
        </div>
      </main>
    </div>
  );
}
