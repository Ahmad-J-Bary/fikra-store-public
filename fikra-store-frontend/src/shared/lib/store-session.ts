import type { ApiUser } from "@/shared/lib/api";
import type { PriceTier } from "@fikra/types";

export type StoreCustomer = { name: string; phone: string; email?: string };

/** Marketers and half/wholesale customers cannot apply a discount code. */
export function blocksDiscountCoupon(tier: PriceTier, marketerSignedIn: boolean): boolean {
  return marketerSignedIn || tier === "half" || tier === "wholesale";
}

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
