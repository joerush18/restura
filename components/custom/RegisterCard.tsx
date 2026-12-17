"use client";

import * as React from "react";

import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@restura/components/ui/form";
import { Button } from "@restura/components/ui/button";
import { Checkbox } from "@restura/components/ui/checkbox";

import { cn } from "@restura/lib/utils";

import useRegister from "@restura/hooks/useRegister";
import { IRegisterValue } from "@restura/types";

import { UseFormReturn } from "react-hook-form";
import { AnimatePresence, motion } from "framer-motion";

import { CustomPhoneInput } from "./CustomPhoneInput";
import TextInput from "./TextInput";
import BrandPanel, { BrandPanelMobileHeader } from "./BrandPanel";
import {
  ArrowRightIcon,
  Loader2,
  Check,
  Globe,
  Store,
  Coffee,
  Cloud,
  Croissant,
  Utensils,
  Mail,
  MapPin,
  Pencil,
  LogOut,
} from "lucide-react";
import { createBusiness } from "@restura/actions/business/action";

import { useUser, useClerk } from "@clerk/nextjs";
import { useToast } from "@restura/components/ui/use-toast";
import { ToastAction } from "@restura/components/ui/toast";
import { useRouter } from "nextjs-toploader/app";
import { RestaurantTypes } from "@restura/data";

const STEP_LABELS = [
  "Your presence",
  "Restaurant details",
  "Contact info",
  "Review & confirm",
];

const RESTAURANT_TYPE_ICONS: Record<string, React.ElementType> = {
  cafe: Coffee,
  cloud_kitchen: Cloud,
  bakery: Croissant,
};

const slideVariants = {
  enter: (direction: number) => ({ x: direction > 0 ? 32 : -32, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (direction: number) => ({ x: direction > 0 ? -32 : 32, opacity: 0 }),
};

export function RegisterCard() {
  const [stepCount, setStepCount] = React.useState(0);
  const [direction, setDirection] = React.useState(1);
  const [agreedToTerms, setAgreedToTerms] = React.useState(false);
  const { form } = useRegister();
  const { user } = useUser();
  const { signOut } = useClerk();
  const [loading, setLoading] = React.useState(false);
  const { toast } = useToast();
  const router = useRouter();

  const goToStep = (index: number) => {
    setDirection(index > stepCount ? 1 : -1);
    setStepCount(index);
  };

  const forwardStep = () => {
    setDirection(1);
    setStepCount((prev) => (prev < steps.length - 1 ? prev + 1 : prev));
  };

  const nextStep = () => {
    switch (stepCount) {
      case 0:
        form.trigger(["restaurantPresence"]).then((res) => {
          if (res) forwardStep();
        });
        break;
      case 1:
        form.trigger(["name", "type"]).then((res) => {
          if (res) forwardStep();
        });
        break;
      case 2:
        form.trigger(["phone", "address", "email"]).then((res) => {
          if (res) forwardStep();
        });
        break;
    }
  };
  const previousStep = () => {
    setDirection(-1);
    setStepCount((prev) => prev - 1);
  };

  const steps = [
    <RegisterFormStepOne form={form} key="step-one" />,
    <RegisterFormStepTwo form={form} key="step-two" />,
    <RegisterFormStepThree form={form} key="step-three" />,
    <RegisterFormStepFour
      form={form}
      key="step-four"
      agreedToTerms={agreedToTerms}
      setAgreedToTerms={setAgreedToTerms}
      onEditStep={goToStep}
    />,
  ];

  const step = steps[stepCount];
  const isLastStep = stepCount === steps.length - 1;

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
    <div className="h-screen w-full flex overflow-hidden">
      <BrandPanel
        title="Let's set up your restaurant."
        description="A few quick steps and your dashboard for orders, tables, menus, and guests will be ready to go."
      >
        <ul className="space-y-3">
          {STEP_LABELS.map((label, index) => {
            const isComplete = index < stepCount;
            const isCurrent = index === stepCount;
            return (
              <li key={label} className="flex items-center gap-3">
                <div
                  className={cn(
                    "h-5 w-5 rounded-full border flex items-center justify-center shrink-0 transition-colors duration-200",
                    isComplete
                      ? "bg-white border-white text-primary"
                      : isCurrent
                        ? "border-white bg-white/20"
                        : "border-white/30",
                  )}
                >
                  {isComplete && <Check className="h-3 w-3" />}
                </div>
                <span
                  className={cn(
                    "text-sm transition-colors duration-200",
                    isCurrent
                      ? "text-white font-medium"
                      : isComplete
                        ? "text-white/90"
                        : "text-white/50",
                  )}
                >
                  {label}
                </span>
              </li>
            );
          })}
        </ul>
      </BrandPanel>

      <div className="flex-1 min-w-0 flex flex-col bg-background overflow-hidden relative">
        {/* Decorative background accents */}
        <div className="pointer-events-none absolute -top-20 -right-20 w-80 h-80 rounded-full bg-primary/5 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 left-0 w-72 h-72 rounded-full bg-chart-2/5 blur-3xl" />

        <div className="relative z-10 flex justify-end px-6 py-5 lg:px-12 lg:py-6 shrink-0">
          <button
            type="button"
            onClick={() => signOut(() => router.push("/sign-in"))}
            className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors duration-200"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign out
          </button>
        </div>

        <div className="relative z-10 flex-1 overflow-y-auto flex flex-col items-center justify-center px-8 pb-10">
          <div className="w-full max-w-xl">
            <BrandPanelMobileHeader />
            <div className="flex items-center gap-4">
              <div className="hidden sm:flex h-14 w-14 rounded-2xl bg-accent text-accent-foreground items-center justify-center shrink-0">
                <Store className="h-7 w-7" aria-hidden />
              </div>
              <div>
                <h1 className="text-3xl sm:text-4xl font-bold text-foreground tracking-tight">
                  Welcome{user?.firstName ? `, ${user.firstName}` : ""}
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  Let&apos;s get your restaurant online in just a few steps.
                </p>
              </div>
            </div>

            <StepIndicator current={stepCount} />

            <Form {...form}>
              <form onSubmit={action} aria-disabled={loading} noValidate>
                <div className="overflow-hidden mt-8 px-2 pb-2">
                  <AnimatePresence
                    mode="wait"
                    initial={false}
                    custom={direction}
                  >
                    <motion.div
                      key={stepCount}
                      custom={direction}
                      variants={slideVariants}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      transition={{ duration: 0.2, ease: "easeOut" }}
                    >
                      {step}
                    </motion.div>
                  </AnimatePresence>
                </div>

                <div className="flex items-center justify-between mt-10 pt-6 border-t border-border">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={previousStep}
                    disabled={stepCount === 0}
                    className={cn("", stepCount === 0 && "opacity-0")}
                  >
                    Back
                  </Button>
                  {isLastStep ? (
                    <Button type="submit" disabled={loading || !agreedToTerms}>
                      Create My Restaurant
                      {loading ? (
                        <Loader2
                          className="ml-3 h-4 w-4 animate-spin motion-reduce:animate-none"
                          aria-hidden
                        />
                      ) : (
                        <ArrowRightIcon className="ml-3 h-4 w-4" />
                      )}
                    </Button>
                  ) : (
                    <Button type="button" onClick={nextStep}>
                      Next
                    </Button>
                  )}
                </div>
              </form>
            </Form>
          </div>
        </div>
      </div>
    </div>
  );
}

function StepHeading({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="space-y-1.5 mb-8">
      <h2 className="text-2xl font-bold text-foreground tracking-tight">
        {title}
      </h2>
      <p className="text-sm text-muted-foreground">{description}</p>
    </div>
  );
}

function StepIndicator({ current }: { current: number }) {
  return (
    <div className="mt-8">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-semibold text-primary uppercase tracking-wider">
          Step {current + 1} of {STEP_LABELS.length}
        </span>
        <span className="text-xs text-muted-foreground">
          {STEP_LABELS[current]}
        </span>
      </div>
      <div className="flex gap-1.5">
        {STEP_LABELS.map((label, index) => (
          <div
            key={label}
            className={cn(
              "h-1.5 flex-1 rounded-full transition-colors duration-300",
              index <= current ? "bg-primary" : "bg-border",
            )}
          />
        ))}
      </div>
    </div>
  );
}

function SelectableOption({
  selected,
  onClick,
  icon,
  title,
  description,
}: {
  selected: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  title: string;
  description?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "w-full flex items-start gap-3 rounded-lg border-2 p-4 text-left transition-colors duration-200",
        selected
          ? "border-primary bg-primary/5 shadow-soft"
          : "border-border hover:border-primary/40 hover:bg-muted/50",
      )}
    >
      <div
        className={cn(
          "h-10 w-10 rounded-lg flex items-center justify-center shrink-0",
          selected
            ? "bg-primary text-primary-foreground"
            : "bg-muted text-muted-foreground",
        )}
      >
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-foreground text-sm">{title}</p>
        {description && (
          <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
        )}
      </div>
      <div
        className={cn(
          "h-5 w-5 rounded-full border flex items-center justify-center shrink-0 mt-0.5",
          selected ? "border-primary bg-primary" : "border-border",
        )}
      >
        {selected && <Check className="h-3 w-3 text-primary-foreground" />}
      </div>
    </button>
  );
}

function SelectableTile({
  selected,
  onClick,
  icon,
  label,
}: {
  selected: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex flex-col items-center justify-center gap-2 rounded-lg border-2 p-4 transition-colors duration-200",
        selected
          ? "border-primary bg-primary/5 shadow-soft"
          : "border-border hover:border-primary/40 hover:bg-muted/50",
      )}
    >
      <div
        className={cn(
          "h-9 w-9 rounded-lg flex items-center justify-center",
          selected
            ? "bg-primary text-primary-foreground"
            : "bg-muted text-muted-foreground",
        )}
      >
        {icon}
      </div>
      <span
        className={cn(
          "text-sm font-medium",
          selected ? "text-foreground" : "text-muted-foreground",
        )}
      >
        {label}
      </span>
    </button>
  );
}

const RegisterFormStepOne = ({
  form,
}: {
  form: UseFormReturn<IRegisterValue, any, any>;
}) => {
  return (
    <>
      <StepHeading
        title="Let us get to know you before we get started."
        description="It will be easier for us to setup your restaurant"
      />
      <FormField
        control={form.control}
        name="restaurantPresence"
        render={({ field }) => (
          <FormItem className="space-y-3">
            <FormControl>
              <div className="space-y-3">
                <SelectableOption
                  selected={field.value === "online"}
                  onClick={() => field.onChange("online")}
                  icon={<Globe className="h-5 w-5" />}
                  title="Online only"
                  description="I only take orders through a website or app"
                />
                <SelectableOption
                  selected={field.value === "both"}
                  onClick={() => field.onChange("both")}
                  icon={<Store className="h-5 w-5" />}
                  title="Online & offline"
                  description="I have a physical restaurant as well as online orders"
                />
              </div>
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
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
      <StepHeading
        title="What would you like to name your restaurant?"
        description="You can always change this later on"
      />
      <TextInput
        form={form}
        placeHolder="eg. Restura kitchen"
        name="name"
        icon={<Utensils className="h-4 w-4" />}
      />
      <FormField
        control={form.control}
        name="type"
        render={({ field }) => (
          <FormItem className="mt-4">
            <div className="grid grid-cols-3 gap-3">
              {RestaurantTypes.map((type, index) => {
                const Icon = RESTAURANT_TYPE_ICONS[type.value] ?? Utensils;
                return (
                  <SelectableTile
                    key={`type-${type.value}-${index + 1}`}
                    selected={field.value === type.value}
                    onClick={() => field.onChange(type.value)}
                    icon={<Icon className="h-4 w-4" />}
                    label={type.label}
                  />
                );
              })}
            </div>
            <FormMessage />
          </FormItem>
        )}
      />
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
      <StepHeading
        title="Little more about yourself"
        description="Will be easier for us to reach out to you"
      />
      <p className="text-xs mb-1 text-muted-foreground">Your business email</p>
      <TextInput
        form={form}
        placeHolder="eg. example@business.com"
        name="email"
        icon={<Mail className="h-4 w-4" />}
      />
      <CustomPhoneInput
        placeHolder="Your phone number"
        value={form.getValues().phone ?? ""}
        country={form.getValues().country}
        error={form.formState.errors.phone?.message}
        setValue={form.setValue}
      />
      <p className="text-xs mb-1 mt-3 text-muted-foreground">Your address</p>
      <TextInput
        form={form}
        placeHolder="eg. 123 street XYZ"
        name="address"
        icon={<MapPin className="h-4 w-4" />}
      />
    </>
  );
};

const RegisterFormStepFour = ({
  form,
  agreedToTerms,
  setAgreedToTerms,
  onEditStep,
}: {
  form: UseFormReturn<IRegisterValue, any, any>;
  agreedToTerms: boolean;
  setAgreedToTerms: (value: boolean) => void;
  onEditStep: (index: number) => void;
}) => {
  const values = form.watch();
  const typeLabel =
    RestaurantTypes.find((t) => t.value === values.type)?.label ?? "—";

  const reviewSections = [
    {
      step: 0,
      rows: [
        {
          label: "Presence",
          value:
            values.restaurantPresence === "online"
              ? "Online only"
              : "Online & offline",
        },
      ],
    },
    {
      step: 1,
      rows: [
        { label: "Restaurant name", value: values.name || "—" },
        { label: "Type", value: typeLabel },
      ],
    },
    {
      step: 2,
      rows: [
        { label: "Email", value: values.email || "—" },
        { label: "Phone", value: values.phone || "—" },
        { label: "Address", value: values.address || "—" },
      ],
    },
  ];

  return (
    <>
      <StepHeading
        title="Review & confirm"
        description="Make sure everything looks right before we create your dashboard"
      />
      <div className="space-y-4">
        <div className="rounded-lg border border-border divide-y divide-border overflow-hidden">
          {reviewSections.map((section) => (
            <div key={section.step} className="p-4 bg-muted/40">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1.5 flex-1 min-w-0">
                  {section.rows.map((row) => (
                    <div key={row.label} className="flex items-baseline gap-2">
                      <span className="text-xs text-muted-foreground w-28 shrink-0">
                        {row.label}
                      </span>
                      <span className="text-sm font-medium text-foreground truncate">
                        {row.value}
                      </span>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => onEditStep(section.step)}
                  className="flex items-center gap-1 text-xs font-medium text-primary hover:text-primary/80 shrink-0"
                >
                  <Pencil className="h-3 w-3" />
                  Edit
                </button>
              </div>
            </div>
          ))}
        </div>

        <label className="flex items-start gap-3 cursor-pointer select-none">
          <Checkbox
            checked={agreedToTerms}
            onCheckedChange={(checked) => setAgreedToTerms(checked === true)}
            className="mt-0.5"
          />
          <span className="text-sm text-muted-foreground">
            I agree to the{" "}
            <span className="text-primary hover:underline cursor-pointer">
              terms and conditions
            </span>
          </span>
        </label>
      </div>
    </>
  );
};
