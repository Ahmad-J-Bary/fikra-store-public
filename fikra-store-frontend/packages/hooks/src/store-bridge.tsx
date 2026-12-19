import { type ReactNode } from "react";
import { StoreBridgeContext, type StoreBridgeValue } from "./store-bridge-context.ts";

export function StoreBridgeProvider({
  value,
  children,
}: {
  value: StoreBridgeValue;
  children: ReactNode;
}) {
  return <StoreBridgeContext.Provider value={value}>{children}</StoreBridgeContext.Provider>;
}

export type { CartLine, StoreBridgeValue } from "./store-bridge-context.ts";
