import { ChevronDown } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../atoms/collapsible.tsx";
import { Switch } from "../atoms/switch.tsx";
import { cn } from "@fikra/utils";

export function PanelSection({
  icon,
  title,
  badge,
  badgeClassName,
  defaultOpen = true,
  open: controlledOpen,
  onOpenChange,
  children,
}: {
  icon?: ReactNode;
  title: string;
  badge?: string | undefined;
  badgeClassName?: string | undefined;
  defaultOpen?: boolean;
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
          <span
            className={cn(
              "ltr-iso rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-bold text-muted-foreground",
              badgeClassName,
            )}
          >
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

export function SwitchRow({
  label,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  // relative: Radix form bubble input is position:absolute and otherwise grows the page.
  return (
    <label className="relative flex items-center gap-2 rounded-lg border bg-surface px-2 py-2.5 md:py-1.5">
      <span className="min-w-0 flex-1 text-xs font-bold md:text-[11px]">{label}</span>
      <Switch
        checked={checked}
        onCheckedChange={onChange}
        disabled={disabled}
        aria-label={label}
        className="scale-90"
      />
    </label>
  );
}
