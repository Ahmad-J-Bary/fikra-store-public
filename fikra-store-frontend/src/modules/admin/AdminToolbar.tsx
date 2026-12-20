import { Search } from "lucide-react";
import type { ReactNode } from "react";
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
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  className?: string;
}) {
  return (
    <label className={cn("relative block w-full min-w-0 sm:min-w-48 sm:flex-1", className)}>
      <span className="sr-only">{placeholder}</span>
      <Search
        className="pointer-events-none absolute inset-s-3 top-1/2 z-10 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
      <Input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="h-11 rounded-xl border bg-surface ps-9 focus-visible:border-ring"
      />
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
