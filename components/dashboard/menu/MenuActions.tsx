"use client";

import { deleteMenu } from "@restura/actions/menu/action";
import ActionAlert from "@restura/components/custom/ActionAlert";
import { ToastAction } from "@restura/components/ui/toast";
import { useToast } from "@restura/components/ui/use-toast";
import { Pencil, Trash2 } from "lucide-react";
import { useRouter } from "nextjs-toploader/app";
import React from "react";
import { IMenuTable } from "./MenuTable";

const MenuActions = ({
  menu,
  restaurantId,
}: {
  menu: IMenuTable;
  restaurantId: string;
}) => {
  const router = useRouter();
  const { toast } = useToast();
  const deleteMenuHandler = async (menuId: string) => {
    try {
      const res = await deleteMenu(menuId);
      if (res) {
        toast({
          variant: "default",
          title: "Menu",
          description: "Menu deleted successfully",
        });
        router.refresh();
      }
    } catch (error) {
      toast({
        variant: "default",
        title: "Uh oh! Something went wrong.",
        description: (error as Error).message,
        action: <ToastAction altText="Try again">Try again</ToastAction>,
      });
    }
  };

  const editMenuHandler = () => {
    router.push(`/${restaurantId}/create_menu/?id=${menu.id}`);
  };

  return (
    <div className="flex items-center space-x-4">
      <Pencil
        className="h-4 w-4 text-chart-3 hover:text-primary "
        onClick={editMenuHandler}
      />
      <ActionAlert
        action={() => {
          deleteMenuHandler(menu.id);
        }}
        name=" menu"
      >
        <Trash2 className="h-4 w-4 text-destructive hover:text-primary " />
      </ActionAlert>
    </div>
  );
};

export default MenuActions;
