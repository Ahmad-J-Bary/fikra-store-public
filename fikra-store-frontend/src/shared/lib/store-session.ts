import type { ApiUser } from "@/shared/lib/api";

export type StoreCustomer = { name: string; phone: string; email?: string };

export function customerFromApiUser(user: ApiUser): StoreCustomer {
  return {
    name: user.fullName || "عميل",
    phone: user.phone,
    email: user.email,
  };
}

export function hasStoreAccount(input: {
  role: string;
  customer: StoreCustomer | null | undefined;
}): input is { role: "customer"; customer: StoreCustomer } {
  return input.role === "customer" && input.customer !== null;
}