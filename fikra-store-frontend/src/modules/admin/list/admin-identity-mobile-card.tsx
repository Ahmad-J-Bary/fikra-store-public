import type { MouseEvent, ReactNode } from "react";
import { cn } from "@/shared/lib/utils";
import { selectedRecordClass } from "@/modules/admin/record-workspace";

type Props = {
  selected?: boolean;
  surfaceClassName: string;
  initial: string;
  title: string;
  subtitle: string;
  badge?: ReactNode;
  date?: string;
  trailing?: ReactNode;
  onOpen: () => void;
  asButton?: boolean;
};

function openFromRow(event: MouseEvent, open: () => void) {
  const target = event.target as HTMLElement;
  if (target.closest("button, a, input, select, [role='combobox'], [role='menuitem']")) return;
  open();
}

export function AdminIdentityMobileCard({
  selected,
  surfaceClassName,
  initial,
  title,
  subtitle,
  badge,
  date,
  trailing,
  onOpen,
  asButton = true,
}: Props) {
  const hasMeta = Boolean(badge || date);
  const shellClass = cn(
    "grid w-full min-h-11 gap-x-3 gap-y-0 rounded-2xl p-3 text-start",
    trailing
      ? "grid-cols-[2.5rem_minmax(0,1fr)_auto_2rem] items-start"
      : hasMeta
        ? "grid-cols-[2.5rem_minmax(0,1fr)_auto] items-start"
        : "grid-cols-[2.5rem_minmax(0,1fr)] items-start",
    surfaceClassName,
    selected && selectedRecordClass,
  );
  const body = (
    <>
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-xs font-black">
        {initial}
      </span>
      <div className="min-w-0">
        <p className="text-xs font-bold leading-snug wrap-break-word">{title}</p>
        <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
          <span className="ltr-iso tabular-nums wrap-break-word">{subtitle}</span>
        </p>
      </div>
      {hasMeta ? (
        <span className="max-w-[5.5rem] grid shrink-0 justify-items-end gap-1 text-xs font-bold text-muted-foreground">
          {badge}
          {date ? (
            <span className="ltr-iso tabular-nums text-[11px] font-medium">{date}</span>
          ) : null}
        </span>
      ) : null}
      {trailing ? (
        <div className="grid size-8 place-items-center justify-self-end">{trailing}</div>
      ) : null}
    </>
  );

  if (asButton) {
    return (
      <button type="button" onClick={onOpen} className={shellClass}>
        {body}
      </button>
    );
  }

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={(event) => openFromRow(event, onOpen)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpen();
        }
      }}
      className={cn(shellClass, "cursor-pointer")}
    >
      {body}
    </div>
  );
}
