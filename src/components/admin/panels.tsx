import { ChevronDown } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useApp } from "@/lib/app-state";
import { Switch } from "@/components/ui/switch";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";

/** Collapsible block that keeps a side panel short. */
export function PanelSection({
  icon,
  title,
  badge,
  defaultOpen = true,
  open: controlledOpen,
  onOpenChange,
  children,
}: {
  icon?: ReactNode;
  title: string;
  badge?: string | undefined;
  defaultOpen?: boolean;
  /** Controlled open state. Keeps the section in sync with a parent accordion. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: ReactNode;
}) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const open = controlledOpen ?? internalOpen;
  const setOpen = (next: boolean) => {
    setInternalOpen(next);
    onOpenChange?.(next);
  };
  return (
    <Collapsible
      open={open}
      onOpenChange={setOpen}
      className="shrink-0 overflow-hidden rounded-2xl border bg-card"
    >
      <CollapsibleTrigger className="flex min-h-11 w-full items-center gap-2 px-2.5 py-2 text-start transition hover:bg-muted/60 md:min-h-0">
        {icon && <span className="text-muted-foreground">{icon}</span>}
        <span className="text-xs font-black">{title}</span>
        {badge && (
          <span className="ltr-iso rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-bold text-muted-foreground">
            {badge}
          </span>
        )}
        <ChevronDown
          className={cn(
            "ms-auto size-4 shrink-0 text-muted-foreground transition-transform duration-200",
            open && "rotate-180",
          )}
          aria-hidden
        />
      </CollapsibleTrigger>
      <CollapsibleContent className="grid gap-2.5 border-t px-2.5 py-2.5">
        {children}
      </CollapsibleContent>
    </Collapsible>
  );
}

/**
 * Shell of an admin edit panel.
 *
 * On a phone it is a bottom sheet: full width, at most 92dvh tall, over a dim
 * backdrop that blocks the list behind it, so the table cannot be touched
 * while the form is open. It closes from the backdrop, the Escape key, or by
 * dragging the handle down. On md+ screens it is the plain inline side panel.
 * The child card keeps its own header, scrolling body and footer.
 */
export function AdminSheet({
  label,
  onClose,
  children,
}: {
  label?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const app = useApp();
  const [dragY, setDragY] = useState(0);
  const startY = useRef<number | null>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && window.matchMedia("(max-width: 767px)").matches) {
        closeRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <>
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        onClick={() => closeRef.current()}
        className="fixed inset-0 z-40 bg-foreground/55 backdrop-blur-[3px] motion-safe:animate-[fade_200ms_ease-out_both] md:hidden"
      />
      <aside
        dir={app.isRtl ? "rtl" : "ltr"}
        aria-label={label}
        style={dragY > 0 ? { transform: `translateY(${dragY}px)` } : undefined}
        className={
          "fixed inset-x-0 bottom-0 z-50 flex max-h-[92dvh] flex-col overflow-hidden rounded-t-[1.75rem] border-x border-t border-border bg-card shadow-pop md:static md:z-auto md:max-h-none md:w-[25rem] md:shrink-0 md:rounded-none md:border-0 md:bg-transparent md:shadow-none " +
          (dragY === 0 ? "motion-safe:transition-transform motion-safe:duration-200" : "")
        }
      >
        <div
          aria-hidden="true"
          className="flex shrink-0 cursor-grab touch-none justify-center pb-1 pt-2.5 active:cursor-grabbing md:hidden"
          onTouchStart={(event) => {
            startY.current = event.touches[0]?.clientY ?? null;
          }}
          onTouchMove={(event) => {
            if (startY.current == null) return;
            const dy = (event.touches[0]?.clientY ?? startY.current) - startY.current;
            setDragY(Math.max(0, dy));
          }}
          onTouchEnd={() => {
            if (dragY > 110) closeRef.current();
            startY.current = null;
            setDragY(0);
          }}
        >
          <span className="h-1.5 w-12 rounded-full bg-border" />
        </div>
        {children}
      </aside>
    </>
  );
}

/** Compact on/off row. */
export function SwitchRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex items-center gap-2 rounded-lg border bg-surface px-2 py-2.5 md:py-1.5">
      <span className="min-w-0 flex-1 text-xs font-bold md:text-[11px]">{label}</span>
      <Switch
        checked={checked}
        onCheckedChange={onChange}
        aria-label={label}
        className="scale-90"
      />
    </label>
  );
}
