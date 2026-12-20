"use client";

import {
  Children,
  forwardRef,
  useLayoutEffect,
  useRef,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type ReactNode,
} from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@fikra/utils";
import { Select, SelectContent, SelectTrigger } from "../atoms/select.tsx";

/** Shared look for list filters. A long label can grow and shrink to stay on one line. */
export const filterControlClass =
  "h-11 min-w-0 basis-0 rounded-xl border bg-surface px-2 text-xs font-bold shadow-none max-lg:[flex:var(--filter-grow,1)_1_0%] lg:w-auto lg:shrink-0 lg:basis-auto lg:px-3 [&>span]:min-w-0 [&>span]:flex-1 [&>span]:overflow-hidden [&>span]:whitespace-nowrap lg:[&>span]:overflow-visible";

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
  children,
}: {
  value: string;
  onValueChange: (value: string) => void;
  placeholder: string;
  /** Closed label. Defaults to the placeholder when the filter is empty. */
  label?: string;
  children: ReactNode;
}) {
  const shown = label || placeholder;
  const ref = useFitFilterLabel(shown);
  const style = { "--filter-grow": filterGrow(shown) } as CSSProperties;
  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger
        ref={ref}
        className={filterControlClass}
        style={style}
        aria-label={placeholder}
      >
        <span>{shown}</span>
      </SelectTrigger>
      <SelectContent>{children}</SelectContent>
    </Select>
  );
}

/** Same closed look as FilterSelect, for a filter that opens a popover instead of a menu. */
export const FilterButton = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & { label: string }
>(function FilterButton({ label, className, children, style, ...props }, forwardedRef) {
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
        filterControlClass,
        "inline-flex items-center justify-between gap-2 hover:bg-muted",
        className,
      )}
      style={{ "--filter-grow": filterGrow(label), ...style } as CSSProperties}
    >
      <span>{children ?? label}</span>
      <ChevronDown className="size-4 shrink-0 opacity-50" aria-hidden />
    </button>
  );
});
