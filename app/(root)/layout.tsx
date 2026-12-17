import { auth } from "@clerk/nextjs";
import { getBusinessByOwner, getStaffHome } from "@restura/services/business.service";
import { redirect } from "next/navigation";
import React from "react";

const RootLayout = async ({ children }: { children: React.ReactNode }) => {
  const { userId } = auth();

  if (!userId) {
    redirect("/sign-in");
  }

  const restaurant = await getBusinessByOwner(userId!);

  if (restaurant) {
    redirect(`/${restaurant.id}`);
  }

  // Staff open their restaurant; its home page sends them on to the page their role uses.
  const staff = await getStaffHome(userId!);
  if (staff) redirect(`/${staff.businessId}`);

  return <main>{children}</main>;
};

export default RootLayout;
