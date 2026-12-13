import { ChevronDown } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Switch } from "@/components/ui/switch";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";

/** Collapsible block that keeps a side panel short. */
export function PanelSection({
  icon,
  title,
  badge,
  defaultOpen = true,
  children,
}: {
  icon?: ReactNode;
  title: string;
  badge?: string | undefined;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <Collapsible
      open={open}
      onOpenChange={setOpen}
      className="shrink-0 overflow-hidden rounded-2xl border bg-card"
    >
      <CollapsibleTrigger className="flex w-full items-center gap-2 px-2.5 py-2 text-start transition hover:bg-muted/60">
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
    <label className="flex items-center gap-2 rounded-lg border bg-surface px-2 py-1.5">
      <span className="min-w-0 flex-1 text-[11px] font-bold">{label}</span>
      <Switch
        checked={checked}
        onCheckedChange={onChange}
        aria-label={label}
        className="scale-90"
      />
    </label>
  );
}
