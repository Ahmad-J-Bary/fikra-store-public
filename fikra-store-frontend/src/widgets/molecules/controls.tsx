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

/* ---------------- layout bits ---------------- */
export function PageHeader({
  title,
  description,
  action,
  breadcrumb,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  breadcrumb?: ReactNode;
}) {
  return (
    <header className="grid gap-2">
      {breadcrumb}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="grid gap-1">
          <h1 className="text-2xl font-black tracking-tight md:text-3xl">{title}</h1>
          {description && <p className="max-w-2xl text-sm text-muted-foreground">{description}</p>}
        </div>
        {action}
      </div>
    </header>
  );
}

export function Field({
  label,
  hint,
  error,
  required,
  htmlFor,
  children,
  inline,
}: {
  label: string;
  hint?: string | undefined;
  error?: string | undefined;
  required?: boolean;
  htmlFor?: string;
  children: ReactNode;
  inline?: boolean;
}) {
  return (
    <div className={inline ? "flex flex-wrap items-center gap-3" : "grid gap-1.5"}>
      <Label htmlFor={htmlFor} className="text-sm font-bold">
        {label}
        {required && <span className="text-danger"> *</span>}
      </Label>
      {children}
      {error ? (
        <p role="alert" className="text-xs font-bold text-danger">
          {error}
        </p>
      ) : (
        hint && <p className="text-xs text-muted-foreground">{hint}</p>
      )}
    </div>
  );
}

export function Chip({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border bg-surface px-3 py-1 text-xs font-bold text-muted-foreground",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function CopyChip({ value, label }: { value: string; label?: string }) {
  const { t } = useApp();
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success(t("common.copied"));
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      toast.error(t("common.error"));
    }
  };
  return (
    <button
      type="button"
      onClick={() => void copy()}
      className="inline-flex min-h-11 items-center gap-2 rounded-xl border bg-surface px-3 text-sm font-bold transition hover:bg-muted"
      aria-label={`${label ?? t("common.copy")}: ${value}`}
    >
      <span className="ltr-iso">{value}</span>
      {copied ? (
        <Check className="size-4 text-success" />
      ) : (
        <Copy className="size-4 text-muted-foreground" />
      )}
    </button>
  );
}

export function QtyStepper({
  value,
  onChange,
  max,
  compact,
}: {
  value: number;
  onChange: (next: number) => void;
  max?: number;
  compact?: boolean;
}) {
  const dec = () => onChange(Math.max(1, value - 1));
  const inc = () => onChange(max === undefined ? value + 1 : Math.min(max, value + 1));
  return (
    <div className="inline-flex items-center gap-1 rounded-xl border bg-surface p-1">
      <button
        type="button"
        onClick={dec}
        disabled={value <= 1}
        aria-label="-"
        className={cn(
          "grid place-items-center rounded-lg transition hover:bg-muted disabled:opacity-40",
          compact ? "size-8" : "size-9",
        )}
      >
        <Minus className="size-4" />
      </button>
      <output className="ltr-iso min-w-8 text-center text-sm font-extrabold">{value}</output>
      <button
        type="button"
        onClick={inc}
        disabled={max !== undefined && value >= max}
        aria-label="+"
        className={cn(
          "grid place-items-center rounded-lg transition hover:bg-muted disabled:opacity-40",
          compact ? "size-8" : "size-9",
        )}
      >
        <Plus className="size-4" />
      </button>
    </div>
  );
}

/* ---------------- confirm ---------------- */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  body,
  confirmLabel,
  onConfirm,
  destructive,
  requireText,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  body: string;
  confirmLabel: string;
  onConfirm: () => void;
  destructive?: boolean;
  requireText?: string;
}) {
  const { t } = useApp();
  const [typed, setTyped] = useState("");
  useEffect(() => {
    if (!open) setTyped("");
  }, [open]);
  const blocked = Boolean(requireText) && typed.trim() !== requireText;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{body}</DialogDescription>
        </DialogHeader>
        {requireText && (
          <Field label={`${t("common.confirm")}: ${requireText}`}>
            <Input value={typed} onChange={(e) => setTyped(e.target.value)} autoFocus />
          </Field>
        )}
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t("common.cancel")}
          </Button>
          <Button
            variant={destructive ? "destructive" : "default"}
            disabled={blocked}
            onClick={() => {
              onConfirm();
              onOpenChange(false);
            }}
          >
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
