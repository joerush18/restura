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
    <div className="flex items-center gap-1">
      <button type="button" onClick={editMenuHandler} aria-label={`Edit ${menu.title}`} className="inline-flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <Pencil className="h-4 w-4 text-chart-3" aria-hidden />
      </button>
      <ActionAlert
        action={() => {
          deleteMenuHandler(menu.id);
        }}
        name=" menu"
      >
        <button type="button" aria-label={`Delete ${menu.title}`} className="inline-flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <Trash2 className="h-4 w-4 text-destructive" aria-hidden />
        </button>
      </ActionAlert>
    </div>
  );
};

export default MenuActions;
