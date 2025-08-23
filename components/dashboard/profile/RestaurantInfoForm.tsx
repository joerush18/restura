"use client";

import React, { useState } from "react";

import { Form } from "@restura/components/ui/form";

import { Business } from "@prisma/client";
import useProfile from "@restura/hooks/useProfile";
import Heading from "@restura/components/custom/Heading";
import TextInput from "@restura/components/custom/TextInput";
import { CustomPhoneInput } from "@restura/components/custom/CustomPhoneInput";
import CustomTypeSelect from "@restura/components/custom/CustomTypeSelect";
import { RestaurantTypes } from "@restura/data";
import SubmitButton from "@restura/components/custom/SubmitButton";
import { useToast } from "@restura/components/ui/use-toast";
import { useRouter } from "nextjs-toploader/app";
import { ToastAction } from "@restura/components/ui/toast";
import useBusiness from "@restura/hooks/useBusiness";
import { IProfileValue } from "@restura/types";
import { updateBusiness } from "@restura/actions/business/action";
import TextArea from "@restura/components/custom/TextArea";
import { Card } from "@restura/components/ui/card";

const RestaurantInfoForm = ({ business }: { business: Business }) => {
  const { form } = useProfile(business);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const { toast } = useToast();
  const router = useRouter();
  const { businessId } = useBusiness();

  // TODO:Phone input set value custom.

  const action: () => void = form.handleSubmit(async (data) => {
    setLoading(true);
    setSuccess(false);

    const _updates: IProfileValue = {
      ...data,
    };

    try {
      const response = await updateBusiness(businessId, _updates);
      if (response) {
        setSuccess(true);
        toast({
          variant: "default",
          title: "Success",
          description: `Business updated successfully`,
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
    } finally {
      setLoading(false);
    }
  });

  return (
    <Card className="w-full p-4">
      <Form {...form}>
        <form
          onSubmit={action}
          aria-disabled={loading}
          className="w-full space-y-2 "
          noValidate
        >
          <div className="flex gap-4 w-full items-center ">
            <TextInput
              form={form}
              placeHolder="eg. Restura kitchen"
              name="name"
              label="Name"
            />
            <TextInput
              form={form}
              placeHolder="eg. example@business.com"
              name="email"
              label="Email"
            />
          </div>
          <TextArea
            form={form}
            placeHolder="eg. Restura kitchen description"
            name="description"
            label="Description"
          />
          <div className="flex gap-4 w-full items-center">
            <TextInput
              form={form}
              placeHolder="eg. 123 street XYZ"
              name="address"
              label="Address"
            />
            <CustomTypeSelect
              control={form.control}
              label="Restaurant type"
              name="type"
              options={RestaurantTypes}
              value={form.getValues().type ?? ""}
              placeHolder="Select your restaurant type"
            />
          </div>
          <CustomPhoneInput
            value={form.getValues().phone ?? ""}
            error={form.formState.errors.phone?.message}
            placeHolder="Phone number"
            setValue={form.setValue}
          />
          <SubmitButton
            label="Save changes"
            loading={loading}
            success={success}
            disabled={loading || !form.formState.isDirty}
          />
        </form>
      </Form>
    </Card>
  );
};

export default RestaurantInfoForm;
