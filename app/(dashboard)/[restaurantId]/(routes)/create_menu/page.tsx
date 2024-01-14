import GoBackButton from "@restura/components/custom/GoBackButton";
import CreateMenuForm from "@restura/components/dashboard/menu/CreateMenuForm";
import prismadb from "@restura/lib/prismadb";
import { ICategory, IMenu } from "@restura/types/type";
import React from "react";

const CreateMenuPage = async ({
  params,
  searchParams,
}: {
  params: {
    restaurantId: string;
  };
  searchParams?: { id: string };
}) => {
  const categories: ICategory[] = await prismadb.category.findMany({
    where: {
      businessId: params.restaurantId,
    },
  });

  let menu: IMenu | null | undefined;
  if (searchParams?.id) {
    menu = await prismadb.menu.findUnique({
      where: {
        id: searchParams?.id,
      },
      include: {
        categories: true,
      },
    });
  }

  return (
    <>
      <GoBackButton />
      <CreateMenuForm categories={categories} menu={menu} />
    </>
  );
};

export default CreateMenuPage;
