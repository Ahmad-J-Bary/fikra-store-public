import { createContext, useContext } from "react";

export type CartLine = {
  productId: string;
  qty: number;
  colorId?: string | null;
};

export type StoreBridgeValue = {
  role: "guest" | "customer" | "admin";
  customer: { name: string; phone: string } | null;
  cart: CartLine[];
  cartCount: number;
  cartTotalUsd: number;
  addToCart: (productId: string, qty?: number, colorId?: string | null) => void;
  setQty: (productId: string, qty: number, colorId?: string | null) => void;
  removeLine: (productId: string, colorId?: string | null) => void;
  clearCart: () => void;
  signOut: () => void;
};

export const StoreBridgeContext = createContext<StoreBridgeValue | null>(null);

export function useStoreBridge(): StoreBridgeValue {
  const value = useContext(StoreBridgeContext);
  if (!value) throw new Error("Store hooks must be used inside StoreBridgeProvider");
  return value;
}
