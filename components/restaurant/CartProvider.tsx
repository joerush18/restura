"use client";

import React, { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { cartKey, type Selection } from "@restura/lib/menu/options";

export interface CartItem {
  /** Line id: the dish id, plus its choices when it has options (see cartKey). */
  id: string;
  menuId: string;
  name: string;
  /** Unit price shown to the customer; the server re-prices everything. */
  price: number;
  quantity: number;
  options?: Selection;
  /** "Large · Hot · “no onions”" */
  optionLabel?: string;
  note?: string;
}

/** Choices made in the options panel. */
export type CartChoice = { options: Selection; note: string; label: string; unitPrice: number };

interface CartContextType {
  cart: CartItem[];
  addToCart: (item: any, choice?: CartChoice) => void;
  /** Adds lines in one go ("Order again", the guest assistant). Lines with choices pass their cartKey as id. */
  addMany: (lines: { id?: string; menuId: string; name: string; price: number; quantity: number; options?: Selection; optionLabel?: string }[]) => void;
  removeFromCart: (itemId: string) => void;
  updateQuantity: (itemId: string, newQuantity: number) => void;
  clearCart: () => void;
  getTotal: () => number;
  getItemCount: () => number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const useCart = () => {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
};

interface CartProviderProps {
  children: ReactNode;
  /** When set, the cart is kept in sessionStorage under this key (survives reloads in the tab). */
  persistKey?: string;
}

export const CartProvider = ({ children, persistKey }: CartProviderProps) => {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  // Read after mount so server and client render the same (empty) cart first.
  useEffect(() => {
    if (!persistKey) return;
    try {
      const saved = sessionStorage.getItem(persistKey);
      // Carts saved before options existed have no menuId: the line id was the dish id.
      if (saved) setCart(JSON.parse(saved).map((i: CartItem) => ({ ...i, menuId: i.menuId ?? i.id })));
    } catch {
      /* corrupt or blocked storage: start empty */
    }
    setLoaded(true);
  }, [persistKey]);

  useEffect(() => {
    if (!persistKey || !loaded) return;
    try {
      sessionStorage.setItem(persistKey, JSON.stringify(cart));
    } catch {
      /* storage full or blocked: cart still works in memory */
    }
  }, [cart, persistKey, loaded]);

  const addToCart = (item: any, choice?: CartChoice) => {
    const id = choice ? cartKey(item.id, choice.options, choice.note) : item.id;
    if (cart.some((c) => c.id === id)) {
      setCart(cart.map((c) => (c.id === id ? { ...c, quantity: c.quantity + 1 } : c)));
      return;
    }
    setCart([
      ...cart,
      {
        id,
        menuId: item.id,
        name: item.title,
        price: choice ? choice.unitPrice : parseFloat(item.price),
        quantity: 1,
        ...(choice && { options: choice.options, note: choice.note || undefined, optionLabel: choice.label || undefined }),
      },
    ]);
  };

  const addMany: CartContextType["addMany"] = (lines) =>
    setCart((prev) => {
      const next = [...prev];
      for (const l of lines) {
        const id = l.id ?? l.menuId;
        const i = next.findIndex((c) => c.id === id);
        if (i >= 0) next[i] = { ...next[i], quantity: next[i].quantity + l.quantity };
        else next.push({ id, menuId: l.menuId, name: l.name, price: l.price, quantity: l.quantity, ...(l.options && { options: l.options, optionLabel: l.optionLabel || undefined }) });
      }
      return next;
    });

  const removeFromCart = (itemId: string) => {
    setCart(cart.filter((item) => item.id !== itemId));
  };

  const updateQuantity = (itemId: string, newQuantity: number) => {
    if (newQuantity <= 0) {
      removeFromCart(itemId);
      return;
    }

    setCart(
      cart.map((item) =>
        item.id === itemId ? { ...item, quantity: newQuantity } : item
      )
    );
  };

  const clearCart = () => {
    setCart([]);
  };

  const getTotal = () => {
    return cart.reduce((total, item) => total + item.price * item.quantity, 0);
  };

  const getItemCount = () => {
    return cart.reduce((count, item) => count + item.quantity, 0);
  };

  const value = {
    cart,
    addToCart,
    addMany,
    removeFromCart,
    updateQuantity,
    clearCart,
    getTotal,
    getItemCount,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};
