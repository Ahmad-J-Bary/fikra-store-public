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

/* ---------------- states ---------------- */
export function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon?: ReactNode;
  title: string;
  body?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-dashed bg-surface-muted/40 px-6 py-14 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-surface text-muted-foreground shadow-card">
        {icon ?? <AlertTriangle className="size-6" />}
      </span>
      <p className="text-base font-extrabold">{title}</p>
      {body && <p className="max-w-sm text-sm text-muted-foreground">{body}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ onRetry }: { onRetry?: () => void }) {
  const { t } = useApp();
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-danger/30 bg-danger-soft/50 px-6 py-12 text-center"
    >
      <AlertTriangle className="size-7 text-danger" />
      <p className="font-extrabold text-danger">{t("common.error")}</p>
      <p className="max-w-sm text-sm text-muted-foreground">{t("common.errorBody")}</p>
      <Button variant="outline" onClick={onRetry ?? (() => window.location.reload())}>
        <RotateCcw className="size-4" />
        {t("common.retry")}
      </Button>
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("skeleton rounded-xl", className)} />;
}

export function ProductGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="overflow-hidden rounded-3xl border bg-surface p-0">
          <Skeleton className="aspect-square w-full rounded-none" />
          <div className="grid gap-2 p-4">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-8 w-24" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function RowsSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="grid gap-2">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-14 w-full rounded-2xl" />
      ))}
    </div>
  );
}

