import { auth } from "@clerk/nextjs";
import { getBusinessByOwner } from "@restura/services/business.service";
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

  return <main>{children}</main>;
};

export default RootLayout;
