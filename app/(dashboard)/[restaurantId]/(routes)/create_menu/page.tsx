import Link from "next/link";
import { requireAccess } from "@restura/lib/auth/access";
import { ArrowLeft } from "lucide-react";
import CreateMenuForm from "@restura/components/dashboard/menu/CreateMenuForm";
import { getCategoriesByBusiness } from "@restura/services/category.service";
import { getMenuById } from "@restura/services/menu.service";
import { ICategory, IMenu } from "@restura/types";
import React from "react";
import { Prisma } from "@prisma/client";
import prismadb from "@restura/lib/prismadb";

const CreateMenuPage = async ({
  params,
  searchParams,
}: {
  params: {
    restaurantId: string;
  };
  searchParams?: { id: string };
}) => {
  await requireAccess(params.restaurantId, "menu.manage");
  const categories: ICategory[] = await getCategoriesByBusiness(params.restaurantId) as ICategory[];

  let menu: IMenu | null | undefined;
  if (searchParams?.id) {
    menu = await getMenuById(searchParams.id) as IMenu;
    if (menu && menu.businessId !== params.restaurantId) menu = null; // only this restaurant's dishes
  }
  // Dishes that already have options, for "Copy options from…"
  const withOptions = (
    await prismadb.menu.findMany({
      where: { businessId: params.restaurantId, NOT: { options: { equals: Prisma.DbNull } } },
      select: { id: true, title: true, options: true },
      orderBy: { title: "asc" },
    })
  ).filter((d) => d.id !== menu?.id);

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <Link
          href={`/${params.restaurantId}/menues`}
          className="inline-flex h-10 items-center gap-2 rounded-full border border-border bg-card px-4 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Menu
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">
          {menu ? `Edit ${menu.title}` : "New dish"}
        </h1>
        <p className="text-muted-foreground">
          {menu ? "Change the details, photo or options, then save." : "Add a dish to your menu. Options like sizes and extras are optional."}
        </p>
      </div>
      <CreateMenuForm categories={categories} menu={menu} copySources={withOptions} />
    </div>
  );
};

export default CreateMenuPage;
