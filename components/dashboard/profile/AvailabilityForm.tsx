"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";

import { Availability as Availablility } from "@prisma/client";
import { Weekdays } from "@restura/data";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@restura/components/ui/popover";
import { Input } from "@restura/components/ui/input";

import { cn } from "@restura/lib/utils";
import SubmitButton from "@restura/components/custom/SubmitButton";
import Heading from "@restura/components/custom/Heading";
import { useToast } from "@restura/components/ui/use-toast";
import {
  createBusinessAvailability,
  deleteBusinessAvailability,
  updateBusinessAvailability,
} from "@restura/actions/business/action";
import { IBusiness } from "@restura/types/type";
import { Button } from "@restura/components/ui/button";
import { useRouter } from "nextjs-toploader/app";
import { Card } from "@restura/components/ui/card";

type Availability = Record<
  string,
  {
    openingHour: string;
    closingHour: string;
    id: string;
  }
>;

const AvailabilityForm = ({ business }: { business: IBusiness }) => {
  const availabilityValues = useCallback(() => {
    const _availabilityValues: Availability = {};
    business.availabilities?.forEach((availability) => {
      _availabilityValues[availability.day] = {
        openingHour: availability.start,
        closingHour: availability.end,
        id: availability.id,
      };
    });
    return _availabilityValues;
  }, [business?.availabilities]);

  useEffect(() => {
    const data = availabilityValues();
    if (data) {
      setAvailabilty(data);
    }
  }, [business.availabilities, availabilityValues]);

  // Place business hours as availabilty hours
  const [availability, setAvailabilty] =
    useState<Availability>(availabilityValues);

  const [loading, setLoading] = useState(false);

  const { toast } = useToast();
  const router = useRouter();

  const ref: React.Ref<HTMLDivElement> | undefined = useRef(null);

  const handleAvailability = async (
    availability: Availability,
    day: string,
    update?: boolean
  ) => {
    setLoading(true);

    const _availability = {
      day: day,
      start: availability[day].openingHour,
      end: availability[day].closingHour,
      businessId: business.id,
    };

    try {
      const res = update
        ? await updateBusinessAvailability(
            availability[day]?.id,
            _availability as Availablility
          )
        : await createBusinessAvailability(_availability as Availablility);
      if (res) {
        if (!update) {
          business.availabilities?.push(res as Availablility);
        }
        toast({
          variant: "default",
          title: "Availability Hours",
          description: `Availability time ${
            update ? "updated" : "created"
          } successfully`,
        });
      }
    } catch (e) {
      toast({
        variant: "destructive",
        title: "Uh oh! Something went wrong.",
        description: (e as Error).message,
      });
    } finally {
      setLoading(false);
      ref.current?.classList.add("hidden");
      router.refresh();
    }
  };

  return (
    <Card className="w-full mt-4 md:mt-0 p-4">
      <Heading
        title="Availability Hours"
        subtitle="Set your availability hours."
      />
      {/* <Button
        className="mt-4"
        variant={"destructive"}
        onClick={async () => {
          await deleteBusinessAvailability(business.id);
        }}
      >
        Reset all
      </Button> */}
      <div className="flex items-center flex-wrap shrink-0 gap-2 mt-3">
        {Weekdays.map((day, index) => {
          const update = Boolean(availability[day]?.id);
          const hasValues = Boolean(
            availability[day]?.openingHour && availability[day]?.closingHour
          );
          const dayAvailability: Availability = {};
          return (
            <Popover key={`day_${index}_${day}`}>
              <PopoverTrigger asChild>
                <span
                  className={cn(
                    "px-3 py-1 rounded-sm bg-transparent border-[1px] border-border hover:cursor-pointer",
                    update && "bg-primary text-white"
                  )}
                >
                  {day}
                </span>
              </PopoverTrigger>
              <PopoverContent ref={ref}>
                <form
                  action={() => {
                    setLoading(true);
                    handleAvailability(availability, day, update);
                  }}
                  className="p-2 flex space-y-3 flex-col"
                >
                  <div>
                    <p className="text-md font-bold">{day}</p>
                    <p className="text-xs">Select opening and closing hours</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-muted-foreground">
                      Opening Hour
                    </p>
                    <Input
                      defaultValue={availability[day]?.openingHour ?? ""}
                      type="time"
                      onChange={(e) => {
                        setAvailabilty((prev) => {
                          dayAvailability[day] = {
                            ...prev[day],
                            openingHour: e.target.value,
                          };
                          return {
                            ...prev,
                            [day]: dayAvailability[day],
                          };
                        });
                      }}
                    />
                  </div>
                  <div className="text-sm font-bold text-muted-foreground">
                    <p>Closing Hour</p>
                    <Input
                      defaultValue={availability[day]?.closingHour ?? ""}
                      type="time"
                      onChange={(e) => {
                        setAvailabilty((prev) => {
                          dayAvailability[day] = {
                            ...prev[day],
                            closingHour: e.target.value,
                          };
                          return {
                            ...prev,
                            [day]: dayAvailability[day],
                          };
                        });
                      }}
                    />
                  </div>
                  <SubmitButton
                    label={update ? "Update" : "Save"}
                    loading={loading}
                    disabled={loading || !hasValues}
                  />
                </form>
              </PopoverContent>
            </Popover>
          );
        })}
      </div>
    </Card>
  );
};

export default AvailabilityForm;
