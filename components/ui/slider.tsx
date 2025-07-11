"use client";

import * as React from "react";
import { cn } from "@restura/lib/utils";

interface SliderProps {
  value: number[];
  onValueChange: (value: number[]) => void;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  className?: string;
}

const Slider = React.forwardRef<HTMLDivElement, SliderProps>(
  (
    {
      value,
      onValueChange,
      min = 0,
      max = 100,
      step = 1,
      disabled = false,
      className,
      ...props
    },
    ref
  ) => {
    const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
      const newValue = Number(event.target.value);
      onValueChange([newValue]);
    };

    return (
      <div
        ref={ref}
        className={cn(
          "relative flex items-center select-none touch-none",
          className
        )}
        {...props}
      >
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value[0]}
          onChange={handleChange}
          disabled={disabled}
          className={cn(
            "relative w-full h-2 appearance-none cursor-pointer rounded-lg bg-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/20",
            disabled && "opacity-50 cursor-not-allowed"
          )}
          style={{
            background: `linear-gradient(to right, #3b82f6 0%, #3b82f6 ${
              ((value[0] - min) / (max - min)) * 100
            }%, #e5e7eb ${
              ((value[0] - min) / (max - min)) * 100
            }%, #e5e7eb 100%)`,
          }}
        />
        <div
          className={cn(
            "absolute w-4 h-4 bg-white border-2 border-primary rounded-full shadow-sm transition-transform",
            disabled && "opacity-50"
          )}
          style={{
            left: `${((value[0] - min) / (max - min)) * 100}%`,
            transform: "translateX(-50%)",
          }}
        />
      </div>
    );
  }
);

Slider.displayName = "Slider";

export { Slider };
