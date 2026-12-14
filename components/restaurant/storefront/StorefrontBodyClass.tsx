"use client";

import { useEffect } from "react";

/**
 * Radix dialogs (cart, booking) portal into <body>, outside the storefront
 * wrapper. Mirroring the classes onto <body> keeps them on the storefront theme.
 */
export default function StorefrontBodyClass({ className }: { className: string }) {
  useEffect(() => {
    const classes = className.split(" ").filter(Boolean);
    document.body.classList.add(...classes);
    return () => document.body.classList.remove(...classes);
  }, [className]);
  return null;
}
