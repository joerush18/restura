"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Menu } from "@prisma/client";
import MenuSchema, { IMenuValue } from "@restura/lib/schema/MenuSchema";
import { IMenu } from "@restura/types/type";
import { useForm } from "react-hook-form";

const useMenu = (menu?: IMenu) => {
  const defaultValues: IMenuValue = {
    title: menu?.title ?? "",
    description: menu?.description ?? "",
    price: menu?.price.toString() ?? "",
    image: menu?.image ?? "",
    categories: menu?.categories?.map((category) => category.id) ?? [],
  };

  const form = useForm<IMenuValue>({
    resolver: zodResolver(MenuSchema),
    defaultValues: {
      ...defaultValues,
    },
  });
  return {
    form,
  };
};

export default useMenu;
