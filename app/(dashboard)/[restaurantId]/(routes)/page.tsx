import { Business } from "@prisma/client";
import Home from "@restura/components/dashboard/home/Home";
import prismadb from "@restura/lib/prismadb";
import React from "react";

interface DashboardPageProps {
  params: {
    restaurantId: string;
  };
}
const DashboardPage = async ({ params }: DashboardPageProps) => {
  const business = await prismadb.business.findFirst({
    where: {
      id: params.restaurantId,
    },
    include: {
      categories: {
        include: {
          menues: true,
        },
      },
      menues: {
        include: {
          categories: true,
        },
      },
    },
  });
  return (
    <div>
      <Home business={business as Business} />
    </div>
  );
};

export default DashboardPage;
