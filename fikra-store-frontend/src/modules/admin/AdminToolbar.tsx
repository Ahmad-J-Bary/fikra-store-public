import { Search, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useApp } from "@/shared/lib/app-state";
import { cn } from "@/shared/lib/utils";
import { FilterButton, filterControlClass } from "@/shared/ui/filter-select";
import { Input } from "@/shared/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";

/**
 * One row under the page title: search and filters only.
 * Add, import and export buttons belong next to the title.
 */
export function AdminToolbar({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("flex shrink-0 flex-wrap items-center gap-2", className)}>{children}</div>
  );
}

export function AdminSearch({
  value,
  onChange,
  placeholder,
  className,
  variant = "field",
  autoFocus = false,
  onClose,
  onOpen,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  className?: string;
  /** `icon` is the phone button. `field` is the text box. */
  variant?: "field" | "icon";
  autoFocus?: boolean;
  onClose?: () => void;
  onOpen?: () => void;
}) {
  const { t } = useApp();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  if (variant === "icon") {
    return (
      <button
        type="button"
        onClick={onOpen}
        aria-label={t("common.search")}
        aria-expanded={false}
        title={t("common.search")}
        className={cn(
          "grid size-11 shrink-0 place-items-center rounded-xl border bg-surface text-foreground",
          className,
        )}
      >
        <Search className="size-4" aria-hidden />
      </button>
    );
  }

  return (
    <label className={cn("relative block w-full min-w-0 sm:min-w-48 sm:flex-1", className)}>
      <span className="sr-only">{placeholder}</span>
      <Search
        className="pointer-events-none absolute inset-s-3 top-1/2 z-10 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
      <Input
        ref={inputRef}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape" && onClose) onClose();
        }}
        placeholder={placeholder}
        className={cn(
          "h-11 rounded-xl border bg-surface ps-9 focus-visible:border-ring",
          onClose && "pe-11",
        )}
      />
      {onClose ? (
        <button
          type="button"
          onClick={onClose}
          aria-label={t("common.close")}
          className="absolute inset-e-1.5 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <X className="size-4" aria-hidden />
        </button>
      ) : null}
    </label>
  );
}

/** Shared look for every filter trigger in the admin toolbar. */
export const adminFilterButton = filterControlClass;

export function AdminFilterMenu({
  label,
  children,
  className,
  width = "w-64",
}: {
  label: string;
  children: ReactNode;
  className?: string;
  width?: string;
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <FilterButton label={label} className={className} />
      </PopoverTrigger>
      <PopoverContent align="end" className={width}>
        {children}
      </PopoverContent>
    </Popover>
  );
}
