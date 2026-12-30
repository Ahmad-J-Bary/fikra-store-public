import { Search, SlidersHorizontal, X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { useApp } from "@/shared/lib/app-state";
import { cn } from "@/shared/lib/utils";
import { FilterBar } from "@/shared/ui/filter-select";
import { Input } from "@/shared/ui/input";

/**
 * One row under the page title: search and filters only.
 * Add, import and export buttons belong next to the title.
 */
export function AdminToolbar({ children, className }: { children: ReactNode; className?: string }) {
  return <FilterBar className={cn("flex flex-wrap items-center", className)}>{children}</FilterBar>;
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
          onClose && "pe-12",
        )}
      />
      {onClose ? (
        <button
          type="button"
          onClick={onClose}
          aria-label={t("common.close")}
          className="absolute inset-e-0 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <X className="size-4" aria-hidden />
        </button>
      ) : null}
    </label>
  );
}

export function AdminFiltersToggle({
  open,
  onToggle,
  activeCount,
  controlsId,
}: {
  open: boolean;
  onToggle: () => void;
  activeCount: number;
  controlsId: string;
}) {
  const { t } = useApp();
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      aria-controls={controlsId}
      aria-label={t("shop.filtersTitle")}
      className={cn(
        "relative grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border border-border/70 bg-card text-foreground shadow-sm transition-colors hover:bg-muted focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring/40",
        (open || activeCount > 0) &&
          "border-ring/40 bg-accent text-accent-foreground hover:bg-accent/85",
      )}
    >
      <SlidersHorizontal className="size-5" aria-hidden />
      {activeCount > 0 ? (
        <span className="absolute -top-1 -end-1 grid size-5 place-items-center rounded-full bg-primary text-[10px] font-extrabold text-primary-foreground shadow-sm">
          {activeCount}
        </span>
      ) : null}
    </button>
  );
}

export function AdminFiltersClear({
  onClear,
  className,
}: {
  onClear: () => void;
  className?: string;
}) {
  const { t } = useApp();
  return (
    <button
      type="button"
      onClick={onClear}
      aria-label={t("shop.clearFilters")}
      title={t("shop.clearFilters")}
      className={cn(
        "grid size-9 shrink-0 cursor-pointer place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring/40",
        className,
      )}
    >
      <X className="size-4" aria-hidden />
    </button>
  );
}
