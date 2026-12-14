"use client";

import { useEffect } from "react";

/**
 * Mirrors a data-* attribute onto <body> so Radix portals (dialogs, popovers,
 * selects), which render outside the themed wrapper, use the same theme.
 */
export default function BodyAttribute({ name, value }: { name: string; value: string }) {
  useEffect(() => {
    document.body.setAttribute(name, value);
    return () => document.body.removeAttribute(name);
  }, [name, value]);
  return null;
}
