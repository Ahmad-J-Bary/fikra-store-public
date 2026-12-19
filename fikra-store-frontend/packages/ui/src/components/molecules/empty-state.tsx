import type { ReactNode } from "react";
import { AlertTriangle } from "lucide-react";

export function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon?: ReactNode;
  title: string;
  body?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-dashed bg-surface-muted/40 px-6 py-14 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-surface text-muted-foreground shadow-card">
        {icon ?? <AlertTriangle className="size-6" />}
      </span>
      <p className="text-base font-extrabold">{title}</p>
      {body && <p className="max-w-sm text-sm text-muted-foreground">{body}</p>}
      {action}
    </div>
  );
}
