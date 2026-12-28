import { X } from "lucide-react";
import type { ReactNode } from "react";
import { AdminSheet } from "@/modules/admin/panels";

export function RecordPanelShell({
  label,
  icon,
  title,
  closeLabel,
  onClose,
  children,
  footer,
  bodyClassName,
  headerAction,
}: {
  label: string;
  icon: ReactNode;
  title: string;
  closeLabel: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  bodyClassName?: string;
  headerAction?: ReactNode;
}) {
  return (
    <AdminSheet onClose={onClose} label={label}>
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden md:rounded-3xl md:border md:bg-card md:shadow-lift">
        <header className="shrink-0 border-b bg-surface-muted/60 px-3.5 py-3 md:px-3 md:py-2">
          <div className="flex items-center gap-2">
            <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground">
              {icon}
            </span>
            <p className="min-w-0 truncate text-sm font-black">{title}</p>
            {headerAction}
            <span className="min-w-0 flex-1" />
            <button
              type="button"
              onClick={onClose}
              aria-label={closeLabel}
              title={closeLabel}
              className="grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground md:size-7"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>
        </header>
        <div className={bodyClassName ?? "min-h-0 flex-1 overflow-y-auto p-3.5 pb-5 md:p-3"}>
          {children}
        </div>
        {footer ? (
          <footer className="flex shrink-0 flex-wrap items-center gap-2 border-t bg-surface-muted/60 p-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] md:flex-nowrap md:p-3">
            {footer}
          </footer>
        ) : null}
      </div>
    </AdminSheet>
  );
}
