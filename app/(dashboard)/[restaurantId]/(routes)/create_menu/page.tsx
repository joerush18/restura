import GoBackButton from "@restura/components/custom/GoBackButton";
import CreateMenuForm from "@restura/components/dashboard/menu/CreateMenuForm";
import { getCategoriesByBusiness } from "@restura/services/category.service";
import { getMenuById } from "@restura/services/menu.service";
import { ICategory, IMenu } from "@restura/types";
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
  const categories: ICategory[] = await getCategoriesByBusiness(params.restaurantId) as ICategory[];

  let menu: IMenu | null | undefined;
  if (searchParams?.id) {
    menu = await getMenuById(searchParams.id) as IMenu;
  }

  return (
    <>
      <GoBackButton />
      <CreateMenuForm categories={categories} menu={menu} />
    </>
  );
};

export default CreateMenuPage;
