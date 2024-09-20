"use client";

import React from "react";

import Heading from "@restura/components/custom/Heading";
import { Button } from "@restura/components/ui/button";
import { useRouter } from "nextjs-toploader/app";

const MenuPageClient = ({ restaurantId }: { restaurantId: string }) => {
  const router = useRouter();
  return (
    <div className="flex justify-between items-center">
      <Heading title="Menues" subtitle="Manage your menues" />
      <Button onClick={() => router.push(`/${restaurantId}/create_menu`)}>
        Add menu
      </Button>
    </div>
  );
};

export default MenuPageClient;
