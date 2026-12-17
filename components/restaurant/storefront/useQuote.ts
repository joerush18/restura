"use client";

import { useEffect, useState } from "react";
import type { CartItem } from "@restura/components/restaurant/CartProvider";

export type PublicQuote = {
  subtotal: number;
  deliveryCharge: number;
  discount: number;
  total: number;
  label: string | null;
  codeStatus: "none" | "applied" | "better" | "invalid";
  codeMessage: string | null;
  nudges: string[];
};

/**
 * The server's price for the basket, with the best deal applied. Debounced and stale-safe:
 * only the latest request's answer is used. null until the first answer (or on an error).
 */
export function useQuote(args: { businessId: string; orderType: string; cart: CartItem[]; code: string; email: string; phone: string; enabled: boolean }) {
  const { businessId, orderType, cart, code, email, phone, enabled } = args;
  const [quote, setQuote] = useState<PublicQuote | null>(null);
  const [loading, setLoading] = useState(false);
  const items = JSON.stringify(cart.map((i) => ({ menuId: i.menuId, quantity: i.quantity, options: i.options })));

  useEffect(() => {
    if (!enabled || items === "[]") {
      setQuote(null);
      return;
    }
    const ctrl = new AbortController();
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        const res = await fetch("/api/deals/quote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ businessId, orderType, items: JSON.parse(items), code, email, phone }),
          signal: ctrl.signal,
        });
        setQuote(res.ok ? await res.json() : null);
      } catch (e) {
        if ((e as Error).name !== "AbortError") setQuote(null);
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }, 400);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [businessId, orderType, items, code, email, phone, enabled]);

  return { quote, loading };
}
