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
    <main>
      <Navbar business={business} />
      {children}
    </main>
  );
}
