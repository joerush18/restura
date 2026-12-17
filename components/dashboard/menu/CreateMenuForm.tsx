"use client";

import { Form } from "@restura/components/ui/form";

import TextInput from "@restura/components/custom/TextInput";
import useMenu from "@restura/hooks/useMenu";
import { useState } from "react";
import SubmitButton from "@restura/components/custom/SubmitButton";
import TextArea from "@restura/components/custom/TextArea";
import CustomMultiSelect from "@restura/components/custom/CustomMultiSelect";
import { useUser } from "@clerk/nextjs";
import { usePathname, useSearchParams } from "next/navigation";
import { useRouter } from "nextjs-toploader/app";
import { createSlug } from "@restura/lib/utils/slugify";
import { useToast } from "@restura/components/ui/use-toast";
import CustomImageSelector from "@restura/components/custom/CustomImageSelector";
import { createMenu, saveMenuOptions, updateMenu } from "@restura/actions/menu/action";
import MenuOptionsEditor, { toDraft, type DraftGroup } from "@restura/components/dashboard/menu/MenuOptionsEditor";
import { cleanGroups } from "@restura/lib/menu/options";
import { ToastAction } from "@restura/components/ui/toast";
import { IMenuValue } from "@restura/lib/schema/MenuSchema";
import { ICategory, IMenu } from "@restura/types";
import { Card } from "@restura/components/ui/card";

const CreateMenuForm = ({
  categories,
  menu,
  copySources = [],
}: {
  categories: ICategory[];
  menu?: IMenu | null;
  copySources?: { id: string; title: string; options: unknown }[];
}) => {
  const [loading, setLoading] = useState(false);
  const [groups, setGroups] = useState<DraftGroup[]>(() => toDraft(menu?.options));
  const [optionsDirty, setOptionsDirty] = useState(false);
  const { form } = useMenu(menu ?? undefined);
  const { user } = useUser();

  const businesId = usePathname().split("/")[1];
  const { toast } = useToast();
  const router = useRouter();

  const id = useSearchParams().get("id");

  const categoryLists = categories.map((item) => {
    return {
      value: item.id,
      label: item.title,
    };
  });

  const action: () => void = form.handleSubmit(async (data) => {
    setLoading(true);
    if (!user) {
      setLoading(false);
      return;
    }
    // Check options first so a bad option never leaves a half-saved dish.
    const cleaned = cleanGroups(groups.map((g) => ({ ...g, max: Math.min(g.max, g.choices.length) })));
    if ("error" in cleaned) {
      toast({ variant: "destructive", title: "Check the options", description: cleaned.error });
      setLoading(false);
      return;
    }
    const _menu: IMenuValue = {
      ...data,
      businessId: businesId,
      slug: createSlug(data.title),
    };

    try {
      const response = id
        ? await updateMenu(id, _menu)
        : await createMenu(_menu);
      if (response && (optionsDirty || (!id && cleaned.groups.length))) {
        const saved = await saveMenuOptions(response.id, cleaned.groups);
        if (!saved.ok) throw new Error(saved.message);
      }
      if (response) {
        toast({
          variant: "default",
          title: "Menu",
          description: `Menu ${id ? "updated" : "created"} successfully`,
        });
        form.reset();
        router.refresh();
        router.push(`/${businesId}/menues`);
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
    <Card className="p-4 mt-2">
      <Form {...form}>
        <form onSubmit={action} className="w-full space-y-4" noValidate>
          <div className="flex flex-col md:flex-row items-start space-y-4 md:space-y-0 md:space-x-4">
            <div className="w-full space-y-4 ">
              <TextInput
                form={form}
                placeHolder="eg. Momo"
                name="title"
                label="Title"
              />
              <TextArea
                form={form}
                placeHolder="eg. These dumplings are typically filled with a mixture of meat or vegetables and are often served with a dipping sauce."
                name="description"
                label="Description"
              />
              <TextInput
                form={form}
                placeHolder="eg. 0.00"
                name="price"
                label="Price ($)"
              />
            </div>
            <div className="w-full space-y-4">
              {/* Categories Selector */}
              <CustomMultiSelect
                control={form.control}
                label="Categories"
                name="categories"
                options={categoryLists}
                placeHolder="Select a category"
              />
              {/* Image */}
              <CustomImageSelector
                control={form.control}
                placeHolder="eg. 0.00"
                name="image"
                label="Menu Image"
              />
            </div>
          </div>
          <MenuOptionsEditor
            groups={groups}
            copySources={copySources}
            onChange={(next) => {
              setGroups(next);
              setOptionsDirty(true);
            }}
          />
          <div className="pt-2">
            <SubmitButton
              label={id ? "Update Menu" : "Create Menu"}
              loading={loading}
              disabled={loading || (!form.formState.isDirty && !optionsDirty)}
            />
          </div>
        </form>
      </Form>
    </Card>
  );
};

export default CreateMenuForm;
