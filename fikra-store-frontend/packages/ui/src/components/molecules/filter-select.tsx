"use client";

import {
  Children,
  forwardRef,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type ReactNode,
} from "react";
import { Check, ChevronDown, X } from "lucide-react";
import { cn } from "@fikra/utils";
import { Popover, PopoverContent } from "../atoms/popover.tsx";
import { Select, SelectContent, SelectTrigger } from "../atoms/select.tsx";

/** Shared look for list filters. A long label can grow and shrink to stay on one line. */
export const filterControlClass =
  "h-11 min-w-0 basis-0 rounded-xl border border-border bg-surface px-2.5 text-xs font-bold text-foreground shadow-none transition-colors hover:bg-muted focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-50 max-lg:[flex:var(--filter-grow,1)_1_0%] lg:w-auto lg:shrink-0 lg:basis-auto lg:px-3 [&>span]:min-w-0 [&>span]:flex-1 [&>span]:overflow-hidden [&>span]:whitespace-nowrap lg:[&>span]:overflow-visible";

/** Subtle active highlight shared by every selected filter across storefront and admin. */
export const filterActiveClass =
  "border-ring/40 bg-accent text-accent-foreground hover:bg-accent/85";

/** Shared toolbar container for filters. Pass `sticky` to pin under the storefront header on scroll. */
export function FilterBar({
  children,
  className,
  id,
  sticky = false,
  role,
  "aria-label": ariaLabel,
}: {
  children: ReactNode;
  className?: string;
  id?: string;
  sticky?: boolean;
  role?: "group";
  "aria-label"?: string;
}) {
  return (
    <div
      id={id}
      role={role}
      aria-label={ariaLabel}
      className={cn(
        "grid gap-2 lg:flex lg:shrink-0 lg:flex-wrap lg:items-center",
        sticky &&
          "fikra-sticky-filters sticky top-16 z-30 -mx-4 border-b border-border/80 bg-background/95 px-4 py-2.5 backdrop-blur-sm md:top-18.5",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** Shared reset action matching filter control height and typography. */
export function FilterClearButton({
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...props}
      className={cn(
        "inline-flex h-11 w-full min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-border bg-surface px-3 text-xs font-bold text-muted-foreground transition-colors hover:border-foreground/30 hover:bg-muted hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring/40 lg:w-auto lg:shrink-0",
        className,
      )}
    >
      <X className="size-4 shrink-0" aria-hidden />
      {children}
    </button>
  );
}

function filterGrow(label: string) {
  return Math.max([...label].length, 4);
}

function useFitFilterLabel(label: string) {
  const ref = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    const trigger = ref.current;
    if (!trigger) return;
    const span = trigger.querySelector("span");
    if (!(span instanceof HTMLElement)) return;
    const fit = () => {
      if (window.matchMedia("(min-width: 1024px)").matches) {
        span.style.fontSize = "";
        return;
      }
      let size = 12;
      span.style.fontSize = `${size}px`;
      while (size > 8 && span.scrollWidth > span.clientWidth + 1) {
        size -= 0.5;
        span.style.fontSize = `${size}px`;
      }
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(trigger);
    window.addEventListener("resize", fit);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, [label]);
  return ref;
}

function assignRef<T>(
  ref: { current: T | null } | ((value: T | null) => void) | null,
  value: T | null,
) {
  if (!ref) return;
  if (typeof ref === "function") ref(value);
  else ref.current = value;
}

const FILTER_MENU_OPEN = "fikra-filter-menu-open";

/** Only one filter window stays open. Opening another filter closes the one already showing. */
function useExclusiveFilterMenu(open: boolean, onClose: () => void) {
  const idRef = useRef({});
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const id = idRef.current;
    const onOtherOpen = (event: Event) => {
      if ((event as CustomEvent<object>).detail !== id) onCloseRef.current();
    };
    window.addEventListener(FILTER_MENU_OPEN, onOtherOpen);
    window.dispatchEvent(new CustomEvent(FILTER_MENU_OPEN, { detail: id }));
    return () => window.removeEventListener(FILTER_MENU_OPEN, onOtherOpen);
  }, [open]);
}

/**
 * Two filters share a row on a small screen.
 * From lg the pairs disappear and each filter joins the surrounding toolbar.
 */
export function FilterRow({ children, className }: { children: ReactNode; className?: string }) {
  const items = Children.toArray(children);
  const pairs: ReactNode[] = [];
  for (let index = 0; index < items.length; index += 2) {
    pairs.push(
      <div key={index} className="flex w-full min-w-0 gap-2 lg:contents">
        {items[index]}
        {items[index + 1] ?? null}
      </div>,
    );
  }
  return <div className={cn("grid w-full gap-2 lg:contents", className)}>{pairs}</div>;
}

export function FilterSelect({
  value,
  onValueChange,
  placeholder,
  label,
  active,
  className,
  children,
}: {
  value: string;
  onValueChange: (value: string) => void;
  placeholder: string;
  /** Closed label. Defaults to the placeholder when the filter is empty. */
  label?: string;
  /** Override active highlight. Defaults to true when value is non-empty and not "all". */
  active?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const shown = label || placeholder;
  const isActive = active ?? (value !== "" && value !== "all");
  const ref = useFitFilterLabel(shown);
  const style = { "--filter-grow": filterGrow(shown) } as CSSProperties;
  const [open, setOpen] = useState(false);
  useExclusiveFilterMenu(open, () => setOpen(false));
  return (
    <Select open={open} onOpenChange={setOpen} value={value} onValueChange={onValueChange}>
      <SelectTrigger
        ref={ref}
        className={cn(filterControlClass, isActive && filterActiveClass, className)}
        style={style}
        aria-label={placeholder}
      >
        <span>{shown}</span>
      </SelectTrigger>
      <SelectContent>{children}</SelectContent>
    </Select>
  );
}

/** Filter window that closes when another filter opens, and still closes on a second trigger click. */
export function FilterPopover({
  open,
  onOpenChange,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
}) {
  useExclusiveFilterMenu(open, () => onOpenChange(false));
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      {children}
    </Popover>
  );
}

/** Same closed look as FilterSelect, for a filter that opens a popover instead of a menu. */
export const FilterButton = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & { label: string; active?: boolean }
>(function FilterButton(
  { label, active = false, className, children, style, ...props },
  forwardedRef,
) {
  const fitRef = useFitFilterLabel(label);
  return (
    <button
      type="button"
      {...props}
      ref={(node) => {
        fitRef.current = node;
        assignRef(forwardedRef, node);
      }}
      className={cn(
        "flex w-full cursor-pointer items-center justify-between gap-2 whitespace-nowrap",
        filterControlClass,
        active && filterActiveClass,
        className,
      )}
      style={{ "--filter-grow": filterGrow(label), ...style } as CSSProperties}
    >
      <span>{children ?? label}</span>
      <ChevronDown className="size-4 shrink-0 opacity-60" aria-hidden />
    </button>
  );
});

/** Same window chrome as the other filter menus: trigger width, compact rows, and a scrollable height. */
export const FilterPopoverContent = forwardRef<
  HTMLDivElement,
  ComponentPropsWithoutRef<typeof PopoverContent>
>(function FilterPopoverContent({ className, align = "start", ...props }, ref) {
  return (
    <PopoverContent
      ref={ref}
      align={align}
      collisionPadding={8}
      className={cn(
        "max-h-(--radix-popover-content-available-height) w-max min-w-(--radix-popover-trigger-width) max-w-[min(calc(100vw-1.5rem),24rem)] overflow-y-auto p-1",
        className,
      )}
      {...props}
    />
  );
});

/** One row inside a filter window, matching the select items used by the other filters. */
export function FilterMenuItem({
  checked = false,
  disabled = false,
  onSelect,
  children,
}: {
  checked?: boolean;
  disabled?: boolean;
  onSelect: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      role="menuitemcheckbox"
      aria-checked={checked}
      disabled={disabled}
      onClick={onSelect}
      className="relative flex w-full cursor-default select-none items-center justify-start rounded-sm py-1.5 pe-2 ps-8 text-start text-sm outline-hidden hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground disabled:pointer-events-none disabled:opacity-50"
    >
      <span className="absolute start-2 flex h-3.5 w-3.5 items-center justify-center">
        {checked ? <Check className="h-4 w-4" aria-hidden /> : null}
      </span>
      {children}
    </button>
  );
}
