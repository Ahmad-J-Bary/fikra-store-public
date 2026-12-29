import type { ReactNode } from "react";
import { Label } from "../atoms/label.tsx";

export function Field({
  label,
  hint,
  error,
  required,
  htmlFor,
  children,
  inline,
}: {
  label: string;
  hint?: string | undefined;
  error?: string | undefined;
  required?: boolean;
  htmlFor?: string;
  children: ReactNode;
  inline?: boolean;
}) {
  return (
    <div className={inline ? "flex flex-wrap items-center gap-x-3 gap-y-1" : "grid gap-1.5"}>
      <Label
        htmlFor={htmlFor}
        className={inline ? "shrink-0 self-center text-sm font-bold" : "text-sm font-bold"}
      >
        {label}
        {required && <span className="text-danger"> *</span>}
      </Label>
      {children}
      {error ? (
        <p
          role="alert"
          className={
            inline ? "w-full text-xs font-bold text-danger" : "text-xs font-bold text-danger"
          }
        >
          {error}
        </p>
      ) : (
        hint && (
          <p
            className={
              inline ? "w-full text-xs text-muted-foreground" : "text-xs text-muted-foreground"
            }
          >
            {hint}
          </p>
        )
      )}
    </div>
  );
}

export function Chip({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border bg-surface px-3 py-1 text-xs font-bold text-muted-foreground ${className ?? ""}`}
    >
      {children}
    </span>
  );
}
