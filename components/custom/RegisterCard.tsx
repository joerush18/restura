"use client";

import * as React from "react";

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@restura/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@restura/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@restura/components/ui/select";
import { Button } from "@restura/components/ui/button";
import { Progress } from "@restura/components/ui/progress";
import { RadioGroup, RadioGroupItem } from "@restura/components/ui/radio-group";

import { cn } from "@restura/lib/utils";

import useRegister from "@restura/hooks/useRegister";
import { IRegisterValue } from "@restura/types";

import { UseFormReturn } from "react-hook-form";

import PhoneInput, { CountryData } from "react-phone-input-2";
import "react-phone-input-2/lib/style.css";

import TextInput from "./TextInput";
import { ArrowRightIcon, Loader } from "lucide-react";
import { createBusiness } from "@restura/actions/business/action";

import { useUser } from "@clerk/nextjs";
import { useToast } from "@restura/components/ui/use-toast";
import { ToastAction } from "@restura/components/ui/toast";
import { useRouter } from "nextjs-toploader/app";
import { RestaurantTypes } from "@restura/data";

export function RegisterCard() {
  const [stepCount, setStepCount] = React.useState(0);
  const { form } = useRegister();
  const { user } = useUser();
  const [loading, setLoading] = React.useState(false);
  const { toast } = useToast();
  const router = useRouter();

  const forwardStep = () => {
    setStepCount((prev) => {
      if (prev < steps.length - 1) {
        return prev + 1;
      }
      return prev;
    });
  };

  const nextStep = () => {
    switch (stepCount) {
      case 0:
        form.trigger(["restaurantPresence"]).then((res) => {
          if (res) {
            forwardStep();
          }
        });
        break;
      case 1:
        form.trigger(["name", "type"]).then((res) => {
          if (res) {
            forwardStep();
          }
        });
        break;
      case 2:
        form.trigger(["phone", "address", "email"]).then((res) => {
          if (res) {
            forwardStep();
          }
        });
        break;
    }
  };
  const previousStep = () => {
    setStepCount(stepCount - 1);
  };

  const steps = [
    <RegisterFormStepOne form={form} key={`step-one`} />,
    <RegisterFormStepTwo form={form} key={`step-two`} />,
    <RegisterFormStepThree form={form} key={`step-three`} />,
    <RegisterFormStepFour form={form} key={`step-four`} />,
  ];

  const step = steps[stepCount];

  const progressValue = () => {
    const value = (100 / steps.length) * (stepCount + 1);
    return value;
  };

  // Create Restaurant
  const action: () => void = form.handleSubmit(async (data) => {
    setLoading(true);
    try {
      const response = await createBusiness(data, user?.id ?? "");
      if (response) {
        router.replace(`/${response.id}`);
      }
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Uh oh! Something went wrong.",
        description: (error as Error).message,
        action: <ToastAction altText="Try again">Try again</ToastAction>,
      });
    } finally {
      setLoading(false);
    }
  });

  return (
    <Card className="w-full md:w-[500px]">
      <div className="px-6 py-4">
        {/* <Image
            src={"/images/nepalancelogo.png"}`
            alt="Logo"
            width={150}
            height={150}
        /> */}
        <p className="text-lg font-bold text-primary">RESTURA</p>
        <p className="mb-2 font-bold text-md"> Welcome {user?.firstName},</p>
        <Progress value={progressValue()} />
      </div>
      <Form {...form}>
        <form onSubmit={action} aria-disabled={loading} noValidate>
          {step}
          {stepCount === steps.length - 1 && (
            <Button className="mb-6 mx-6" type="submit" disabled={loading}>
              Proceed to Dashboard
              {loading ? (
                <Loader className="ml-3 h-4 w-4 animate-spin" />
              ) : (
                <ArrowRightIcon className="ml-3 h-4 w-4" />
              )}
            </Button>
          )}
        </form>
      </Form>

      <CardFooter className="flex justify-between">
        <Button
          variant="outline"
          onClick={previousStep}
          disabled={stepCount === 0}
          className={cn("", stepCount === 0 && "opacity-0")}
        >
          Back
        </Button>
        <Button
          onClick={nextStep}
          className={cn("", stepCount === steps.length - 1 && "opacity-0 ")}
        >
          Next
        </Button>
      </CardFooter>
    </Card>
  );
}

const RegisterFormStepOne = ({
  form,
}: {
  form: UseFormReturn<IRegisterValue, any, any>;
}) => {
  return (
    <>
      <CardHeader>
        <CardTitle>Let us get to know you before we get started.</CardTitle>
        <CardDescription>
          It will be easier for us to setup your restaurant
        </CardDescription>
      </CardHeader>
      <CardContent>
        <FormField
          control={form.control}
          name="restaurantPresence"
          render={({ field }) => (
            <FormItem className="space-y-3">
              <FormControl>
                <RadioGroup
                  onValueChange={field.onChange}
                  defaultValue={field.value}
                  className="flex flex-col space-y-1"
                >
                  <FormItem className="flex items-center space-x-3 space-y-0">
                    <FormControl>
                      <RadioGroupItem value="online" />
                    </FormControl>
                    <FormLabel className="font-normal">
                      I have online restaurant only
                    </FormLabel>
                  </FormItem>
                  <FormItem className="flex items-center space-x-3 space-y-0">
                    <FormControl>
                      <RadioGroupItem value="both" />
                    </FormControl>
                    <FormLabel className="font-normal">
                      I have both online and offline restaurant
                    </FormLabel>
                  </FormItem>
                </RadioGroup>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </CardContent>
    </>
  );
};

const RegisterFormStepTwo = ({
  form,
}: {
  form: UseFormReturn<IRegisterValue, any, any>;
}) => {
  return (
    <>
      <CardHeader>
        <CardTitle>What would you like to name your restaurant ?</CardTitle>
        <CardDescription>You can always change this later on</CardDescription>
      </CardHeader>
      <CardContent>
        <TextInput form={form} placeHolder="eg. Restura kitchen" name="name" />
        <FormField
          control={form.control}
          name="type"
          render={({ field }) => (
            <FormItem className="mt-3">
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select your restaurant type" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {RestaurantTypes.map((type, index) => (
                    <SelectItem
                      key={`type-${type.value}-${index + 1}`}
                      value={type.value}
                    >
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
      </CardContent>
    </>
  );
};

const RegisterFormStepThree = ({
  form,
}: {
  form: UseFormReturn<IRegisterValue, any, any>;
}) => {
  return (
    <>
      <CardHeader>
        <CardTitle>Little more about yourself</CardTitle>
        <CardDescription>
          Will be easier for us to reach out to you
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-xs mb-1">Your business email</p>
        <TextInput
          form={form}
          placeHolder="eg. example@business.com"
          name="email"
        />
        <p className="text-xs mb-1 mt-2">Your phone number</p>
        <PhoneInput
          containerStyle={{
            width: "100%",
            borderColor: "#E4E4E7",
            marginBottom: "8px",
          }}
          value={form.getValues().phone ?? ""}
          inputStyle={{ width: "100%", borderColor: "#E4E4E7" }}
          country={"us"}
          onChange={(phone, country: CountryData) => {
            form.setValue("phone", phone);
            form.setValue("country", country?.countryCode ?? "");
          }}
        />
        {form.formState.errors.phone && (
          <p className="text-red-500 text-sm mb-2">
            {form.formState.errors.phone.message}
          </p>
        )}
        <p className="text-xs mb-1">Your address</p>
        <TextInput
          form={form}
          placeHolder="eg. 123 street XYZ"
          name="address"
        />
      </CardContent>
    </>
  );
};

const RegisterFormStepFour = ({}: {
  form: UseFormReturn<IRegisterValue, any, any>;
}) => {
  return (
    <>
      <CardHeader>
        <CardTitle>Let us create your resturant dashboard</CardTitle>
        <CardDescription>
          By clicking on the button below you agree to our <br />
          <span className="hover:underline cursor-pointer text-primary">
            terms and conditions.
          </span>
        </CardDescription>
      </CardHeader>
    </>
  );
};
