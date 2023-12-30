import { auth } from "@clerk/nextjs";
import prismadb from "@restura/lib/prismadb";
import { redirect } from "next/navigation";
import React from "react";

const RootLayout = async ({ children }: { children: React.ReactNode }) => {
  const { userId } = auth();

  if (!userId) {
    redirect("/sign-in");
  }

  const restaurant = await prismadb.business.findFirst({
    where: {
      ownerId: userId,
    },
  });

  if (restaurant) {
    redirect(`/${restaurant.id}`);
  }

  return <main>{children}</main>;
};

export default RootLayout;
