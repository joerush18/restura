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
  });
  return (
    <div>
      <p className="text-2xl font-bold text-primary">Dashboard</p>
      <p className="text-sm  text-muted-foreground">
        Welcome to {business?.name} Admin !
      </p>
    </div>
  );
};

export default DashboardPage;
