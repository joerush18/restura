import MenuLists from "@restura/components/dashboard/menu/MenuLists";
import MenuPageClient from "@restura/components/dashboard/menu/MenuPageClient";
import prismadb from "@restura/lib/prismadb";
import { IMenu } from "@restura/types/type";
import React from "react";

const MenuesPage = async ({
  params,
}: {
  params: {
    restaurantId: string;
  };
}) => {
  const menues: IMenu[] = await prismadb.menu.findMany({
    where: {
      businessId: params.restaurantId,
    },
    include: {
      categories: true,
    },
  });

  return (
    <div>
      <MenuPageClient restaurantId={params.restaurantId} />
      <MenuLists menues={menues} />
    </div>
  );
};

export default MenuesPage;
