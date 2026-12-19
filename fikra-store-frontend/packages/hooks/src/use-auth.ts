import { useStoreBridge } from "./store-bridge-context.ts";

export function useAuth() {
  const store = useStoreBridge();
  return {
    role: store.role,
    customer: store.customer,
    isAdmin: store.role === "admin",
    isCustomer: store.role === "customer",
    signOut: store.signOut,
  };
}
