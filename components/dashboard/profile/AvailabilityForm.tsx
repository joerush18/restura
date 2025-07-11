"use client";

import React, { useState, useCallback, useEffect, useRef } from "react";
import { Card } from "@restura/components/ui/card";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@restura/components/ui/popover";
import { Input } from "@restura/components/ui/input";
import { Clock } from "lucide-react";
import { cn } from "@restura/lib/utils";
import { useToast } from "@restura/components/ui/use-toast";
import { useRouter } from "nextjs-toploader/app";
import { IBusiness } from "@restura/types/type";
import { Availability } from "@prisma/client";
import {
  createBusinessAvailability,
  updateBusinessAvailability,
} from "@restura/actions/business/action";
import SubmitButton from "@restura/components/custom/SubmitButton";

const Weekdays = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

type AvailabilityData = Record<
  string,
  {
    openingHour: string;
    closingHour: string;
    id: string;
  }
>;

interface CreateAvailabilityData {
  day: string;
  start: string;
  end: string;
  businessId: string;
}

const AvailabilityForm = ({ business }: { business: IBusiness }) => {
  const availabilityValues = useCallback(() => {
    const _availabilityValues: AvailabilityData = {};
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
    useState<AvailabilityData>(availabilityValues);

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const { toast } = useToast();
  const router = useRouter();

  const ref: React.Ref<HTMLDivElement> | undefined = useRef(null);

  const handleAvailability = async (
    availability: AvailabilityData,
    day: string,
    update?: boolean
  ) => {
    setLoading(true);
    setSuccess(false);

    const _availability: CreateAvailabilityData = {
      day: day,
      start: availability[day].openingHour,
      end: availability[day].closingHour,
      businessId: business.id,
    };

    try {
      const res = update
        ? await updateBusinessAvailability(
            availability[day]?.id,
            _availability as Availability
          )
        : await createBusinessAvailability(_availability as Availability);
      if (res) {
        if (!update) {
          business.availabilities?.push(res);
        }
        setSuccess(true);
        toast({
          variant: "default",
          title: "Success",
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
      <div className="flex items-center flex-wrap shrink-0 gap-2 mt-3">
        {Weekdays.map((day, index) => {
          const update = Boolean(availability[day]?.id);
          const hasValues = Boolean(
            availability[day]?.openingHour && availability[day]?.closingHour
          );
          const dayAvailability: AvailabilityData = {};
          return (
            <Popover key={`day_${index}_${day}`}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className={cn(
                    "px-4 py-2 rounded-xl border border-gray-200 bg-gray-50 text-gray-700 font-semibold shadow-sm transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary/40 hover:bg-primary/10 hover:text-primary",
                    update &&
                      "bg-primary text-white border-primary shadow-md hover:bg-primary hover:text-white"
                  )}
                >
                  {day}
                </button>
              </PopoverTrigger>
              <PopoverContent
                ref={ref}
                className="rounded-xl shadow-lg border border-gray-200 w-72 p-5 bg-white"
              >
                <form
                  action={() => {
                    setLoading(true);
                    handleAvailability(availability, day, update);
                  }}
                  className="flex flex-col gap-4"
                >
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-gray-700">
                      Opening Hour
                    </p>
                    <div className="relative">
                      <Clock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <Input
                        defaultValue={availability[day]?.openingHour ?? ""}
                        type="time"
                        className="pl-10 rounded-lg bg-gray-50 border border-gray-200 shadow-sm py-2 text-base focus:ring-2 focus:ring-primary focus:border-primary transition-all duration-200"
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
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-gray-700">
                      Closing Hour
                    </p>
                    <div className="relative">
                      <Clock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <Input
                        defaultValue={availability[day]?.closingHour ?? ""}
                        type="time"
                        className="pl-10 rounded-lg bg-gray-50 border border-gray-200 shadow-sm py-2 text-base focus:ring-2 focus:ring-primary focus:border-primary transition-all duration-200"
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
                  </div>
                  <SubmitButton
                    label={update ? "Update" : "Save"}
                    loading={loading}
                    success={success}
                    disabled={loading || !hasValues}
                    className="mt-2"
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
