"use client";

import { useUser } from "@clerk/nextjs";
import { Category } from "@prisma/client";
import { createCategory } from "@restura/actions/category/action";
import SubmitButton from "@restura/components/custom/SubmitButton";
import TextInput from "@restura/components/custom/TextInput";
import { Form } from "@restura/components/ui/form";
import { ToastAction } from "@restura/components/ui/toast";
import { useToast } from "@restura/components/ui/use-toast";

import useCategory from "@restura/hooks/useCategory";
import { CategoryValue } from "@restura/lib/schema/categorySchema";
import { createSlug } from "@restura/lib/utils/slugify";
import { usePathname } from "next/navigation";
import { useRouter } from "nextjs-toploader/app";
import { useState } from "react";

const AddCategoryForm = ({ onClose }: { onClose: () => void }) => {
  const { form } = useCategory();
  const [loading, setLoading] = useState(false);
  const { user } = useUser();
  const businesId = usePathname().split("/")[1];

  const router = useRouter();
  const { toast } = useToast();

  if (!user) {
    return null;
  }

  // Create Category
  const action: () => void = form.handleSubmit(async (data) => {
    setLoading(true);
    if (!user) {
      setLoading(false);
      return;
    }
    const _category: CategoryValue = {
      ...data,
      businessId: businesId,
      slug: createSlug(data.title),
    };

    try {
      const response = await createCategory(_category);
      if (response) {
        toast({
          variant: "default",
          title: "Category",
          description: "Category created successfully",
        });
        onClose();
        router.refresh();
      }
    } catch (error) {
      toast({
        variant: "default",
        title: "Uh oh! Something went wrong.",
        description: (error as Error).message,
        action: <ToastAction altText="Try again">Try again</ToastAction>,
      });
    } finally {
      setLoading(false);
    }
  });

  return (
    <Form {...form}>
      <form
        onSubmit={action}
        aria-disabled={loading}
        className="mt-4 w-full space-y-2 "
      >
        <TextInput
          form={form}
          placeHolder="eg. Fast food"
          name="title"
          label="Title"
        />
        <TextInput
          form={form}
          placeHolder="eg. Foods are for quick hunger."
          name="description"
          label="Description"
        />
        <SubmitButton
          label="SAVE"
          className="mt-4"
          loading={loading}
          disabled={loading || !form.formState.isDirty}
        />
      </form>
    </Form>
  );
};
export default AddCategoryForm;
