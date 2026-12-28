import type { MarketerStatus, MerchantApplication } from "@/shared/lib/api";
import type { OrderStatus, PriceTier } from "@/shared/lib/mock";

const orderSurfaces: Record<OrderStatus, string> = {
  new: "border-s-info bg-info-soft/25",
  confirmed: "border-s-accent bg-accent/20",
  completed: "border-s-success bg-success-soft/25",
  cancelled: "border-s-danger bg-danger-soft/25",
};

const tierSurfaces: Record<PriceTier, string> = {
  wholesale: "border-s-success bg-success-soft/25",
  half: "border-s-accent bg-accent/20",
  retail: "border-s-border bg-card",
};

const applicationSurfaces: Record<MerchantApplication["status"], string> = {
  approved: "border-s-success bg-success-soft/25",
  rejected: "border-s-danger bg-danger-soft/25",
  pending: "border-s-accent bg-accent/20",
};

const marketerSurfaces: Record<MarketerStatus, string> = {
  active: "border-s-success bg-success-soft/25",
  pending: "border-s-accent bg-accent/20",
  suspended: "border-s-warning bg-warning-soft/25",
  rejected: "border-s-danger bg-danger-soft/25",
};

export function orderMobileSurface(status: OrderStatus): string {
  return `border border-s-4 ${orderSurfaces[status]}`;
}

export function customerTierMobileSurface(tier: PriceTier): string {
  return `border border-s-4 ${tierSurfaces[tier]}`;
}

export function applicationMobileSurface(status: MerchantApplication["status"]): string {
  return `border border-s-4 ${applicationSurfaces[status]}`;
}

export function marketerMobileSurface(status: MarketerStatus): string {
  return `border border-s-4 ${marketerSurfaces[status]}`;
}
