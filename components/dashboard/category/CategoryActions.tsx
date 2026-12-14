"use client";

import { deleteCategory } from "@restura/actions/category/action";
import ActionAlert from "@restura/components/custom/ActionAlert";
import { ToastAction } from "@restura/components/ui/toast";
import { useToast } from "@restura/components/ui/use-toast";
import { Trash2 } from "lucide-react";
import { useRouter } from "nextjs-toploader/app";
import React from "react";

const CategoryActions = ({ categoryId }: { categoryId: string }) => {
  const router = useRouter();
  const { toast } = useToast();
  const deleteCategoryHandler = async (categoryId: string) => {
    try {
      const res = await deleteCategory(categoryId);
      if (res) {
        toast({
          variant: "default",
          title: "Category",
          description: "Category deleted successfully",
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
  return (
    <>
      <ActionAlert
        action={() => {
          deleteCategoryHandler(categoryId);
        }}
        name=" category"
      >
        <Trash2 className="h-4 w-4 text-destructive hover:text-primary " />
      </ActionAlert>
    </>
  );
};

export default CategoryActions;
