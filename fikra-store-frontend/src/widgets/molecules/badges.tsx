import { useEffect, useState, type ReactNode } from "react";
import { AlertTriangle, Check, Copy, Minus, Plus, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/shared/lib/utils";
import { useApp } from "@/shared/lib/app-state";
import type {
  Availability,
  Discount,
  Order,
  OrderStatus,
  PaymentStatus,
  Product,
} from "@/shared/lib/mock";
import { finalUsd, discountPct, tierUnitUsd } from "@/shared/lib/mock";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";

/* ---------------- badges ---------------- */
const orderTone: Record<OrderStatus, string> = {
  new: "bg-info-soft text-info",
  confirmed: "bg-accent text-accent-foreground",
  completed: "bg-success-soft text-success",
  cancelled: "bg-danger-soft text-danger",
};

export function StatusBadge({ status, className }: { status: OrderStatus; className?: string }) {
  const { t } = useApp();
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold",
        orderTone[status],
        className,
      )}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {t(`status.${status}`)}
    </span>
  );
}

const availTone: Record<Availability, string> = {
  available: "bg-success-soft text-success",
  limited: "bg-warning-soft text-warning",
  soldout: "bg-muted text-muted-foreground",
};

export function AvailabilityBadge({ value }: { value: Availability }) {
  const { t } = useApp();
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold",
        availTone[value],
      )}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {t(`status.${value}`)}
    </span>
  );
}

export function PaymentBadge({ status }: { status: PaymentStatus }) {
  const { t } = useApp();
  const tone =
    status === "paid"
      ? "bg-success-soft text-success"
      : status === "refundedOutside"
        ? "bg-warning-soft text-warning"
        : "bg-danger-soft text-danger";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold",
        tone,
      )}
    >
      {t(`status.${status}`)}
    </span>
  );
}

export function InvoiceBadge({ order }: { order: Order }) {
  const { t } = useApp();
  return order.invoice ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-1 text-xs font-bold text-accent-foreground">
      {t("status.invoiceIssued")}
      <span className="ltr-iso opacity-70">{order.invoice.no}</span>
    </span>
  ) : (
    <span className="inline-flex items-center rounded-full bg-muted px-2.5 py-1 text-xs font-bold text-muted-foreground">
      {t("status.invoiceNotIssued")}
    </span>
  );
}

export function ProductStatusBadge({ status }: { status: Product["status"] }) {
  const { t } = useApp();
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold",
        status === "active" ? "bg-success-soft text-success" : "bg-muted text-muted-foreground",
      )}
    >
      {t(`status.${status}`)}
    </span>
  );
}

