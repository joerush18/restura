"use client";

import React, { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { cn } from "@restura/lib/utils";
import { useCart } from "@restura/components/restaurant/CartProvider";
import type { OptionGroup } from "@restura/lib/menu/options";
import DishOptionsDialog from "./DishOptionsDialog";

export type CartDish = {
  id: string;
  title: string;
  price: string;
  isAvailable?: boolean;
  description?: string;
  options?: OptionGroup[];
};

/** "Add" pill that turns into a − qty + stepper once the dish is in the cart. */
export default function AddToCartButton({
  dish,
  variant = "pill",
  className,
}: {
  dish: CartDish;
  variant?: "pill" | "compact";
  className?: string;
}) {
  const { cart, addToCart, updateQuantity } = useCart();
  const [choosing, setChoosing] = useState(false);
  const inCart = cart.find((c) => c.id === dish.id);
  const unavailable = dish.isAvailable === false;
  const hasOptions = !!dish.options?.length;
  // Dishes with options can sit in the cart as several lines (Large, Regular…): count them all.
  const optionCount = hasOptions ? cart.filter((c) => c.menuId === dish.id).reduce((n, c) => n + c.quantity, 0) : 0;

  if (unavailable) {
    return (
      <span className={cn("text-xs font-semibold uppercase tracking-wider text-muted-foreground", className)}>
        Sold out
      </span>
    );
  }

  if (hasOptions) {
    return (
      <>
        <button
          type="button"
          onClick={() => setChoosing(true)}
          aria-label={`Choose options for ${dish.title}${optionCount ? `, ${optionCount} in your order` : ""}`}
          aria-haspopup="dialog"
          className={cn(
            "group relative inline-flex h-11 items-center justify-center gap-2 rounded-full bg-foreground text-background transition-all hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:scale-95",
            variant === "pill" ? "px-5 text-sm font-semibold" : "w-11",
            className,
          )}
        >
          <Plus className="h-4 w-4 transition-transform group-hover:rotate-90" aria-hidden />
          {variant === "pill" && "Choose & add"}
          {optionCount > 0 && (
            <span
              className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-bold tabular-nums text-primary-foreground ring-2 ring-background"
              aria-hidden
            >
              {optionCount}
            </span>
          )}
        </button>
        <DishOptionsDialog
          dish={{ ...dish, options: dish.options! }}
          open={choosing}
          onOpenChange={setChoosing}
          onAdd={(choice) => addToCart(dish, choice)}
        />
      </>
    );
  }

  if (inCart) {
    return (
      <div
        className={cn(
          "inline-flex h-11 items-center rounded-full border border-foreground/80 bg-card",
          className,
        )}
      >
        <button
          type="button"
          onClick={() => updateQuantity(dish.id, inCart.quantity - 1)}
          className="flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={`Remove one ${dish.title}`}
        >
          <Minus className="h-4 w-4" />
        </button>
        <span className="min-w-6 text-center text-sm font-bold tabular-nums" aria-live="polite">
          {inCart.quantity}
        </span>
        <button
          type="button"
          onClick={() => addToCart(dish)}
          className="flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={`Add one more ${dish.title}`}
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => addToCart(dish)}
      aria-label={`Add ${dish.title} to order`}
      className={cn(
        "group inline-flex h-11 items-center justify-center gap-2 rounded-full bg-foreground text-background transition-all hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:scale-95",
        variant === "pill" ? "px-5 text-sm font-semibold" : "w-11",
        className,
      )}
    >
      <Plus className="h-4 w-4 transition-transform group-hover:rotate-90" aria-hidden />
      {variant === "pill" && "Add to order"}
    </button>
  );
}
