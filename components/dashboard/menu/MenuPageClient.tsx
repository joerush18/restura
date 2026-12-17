"use client";

import React from "react";

import Heading from "@restura/components/custom/Heading";
import { Button } from "@restura/components/ui/button";
import { useRouter } from "nextjs-toploader/app";
import ImportButton from "@restura/components/dashboard/menu/import/ImportButton";

const MenuPageClient = ({ restaurantId }: { restaurantId: string }) => {
  const router = useRouter();
  return (
    <div className="flex justify-between items-center">
      <Heading title="Dishes" subtitle="Every dish on your menu" />
      <div className="flex flex-wrap items-center gap-2">
        <ImportButton businessId={restaurantId} />
        <Button onClick={() => router.push(`/${restaurantId}/create_menu`)}>
          Add menu
        </Button>
      </div>
    </div>
  );
};

export default MenuPageClient;
