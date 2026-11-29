"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { addItem, readCart, removeItem, updateItem, writeCart, type CartItem } from "@/lib/cart";
import { CART_STORAGE_KEY } from "@/lib/site";

type CartApi = {
  items: CartItem[];
  add: (item: CartItem) => void;
  remove: (id: string) => void;
  update: (id: string, patch: Partial<Omit<CartItem, "id">>) => void;
  clear: () => void;
};

const CartContext = createContext<CartApi | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  // Empty on the server and on the first client render (no hydration mismatch); filled from storage after mount.
  const [items, setItems] = useState<CartItem[]>([]);

  useEffect(() => {
    setItems(readCart());
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === CART_STORAGE_KEY) setItems(readCart());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const commit = useCallback((fn: (prev: CartItem[]) => CartItem[]) => {
    setItems((prev) => {
      const next = fn(prev);
      writeCart(next);
      return next;
    });
  }, []);

  const api = useMemo<CartApi>(
    () => ({
      items,
      add: (item) => commit((prev) => addItem(prev, item)),
      remove: (id) => commit((prev) => removeItem(prev, id)),
      update: (id, patch) => commit((prev) => updateItem(prev, id, patch)),
      clear: () => commit(() => []),
    }),
    [items, commit],
  );

  return <CartContext.Provider value={api}>{children}</CartContext.Provider>;
}

export function useCart(): CartApi {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart() outside <CartProvider>");
  return ctx;
}
