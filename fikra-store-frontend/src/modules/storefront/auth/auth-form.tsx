import { Eye, EyeOff } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { authDescribedBy, authInputClass } from "@/modules/storefront/auth/auth-fields";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";

export function AuthField({
  id,
  label,
  required,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  required?: boolean | undefined;
  error?: string | undefined;
  hint?: string | undefined;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id} className="text-sm font-bold leading-normal">
        {label}
        {required ? <span className="text-danger"> *</span> : null}
      </Label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-sm font-bold leading-normal text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-sm leading-normal text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function PasswordInput({
  id,
  value,
  onChange,
  onBlur,
  show,
  onToggleShow,
  invalid,
  hint,
  autoComplete,
  placeholder,
  toggleLabel,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  show: boolean;
  onToggleShow: () => void;
  invalid: boolean;
  hint?: boolean | undefined;
  autoComplete: string;
  placeholder: string;
  toggleLabel: string;
}) {
  return (
    <div className="relative">
      <Input
        id={id}
        type={show ? "text" : "password"}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
        className={authInputClass(invalid, "pe-12")}
        autoComplete={autoComplete}
        placeholder={placeholder}
        aria-invalid={invalid || undefined}
        aria-describedby={authDescribedBy(
          id,
          invalid ? "error" : undefined,
          hint ? "hint" : undefined,
        )}
      />
      <button
        type="button"
        onClick={onToggleShow}
        aria-label={toggleLabel}
        className="absolute inset-e-0.5 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-lg text-muted-foreground hover:bg-muted"
      >
        {show ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
      </button>
    </div>
  );
}

export function FormProblems({
  title,
  items,
  focusToken,
}: {
  title: string;
  items: { id: string; message: string }[];
  focusToken: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (focusToken > 0 && items.length > 0) ref.current?.focus();
  }, [focusToken, items.length]);
  if (items.length === 0) return null;
  return (
    <div
      ref={ref}
      tabIndex={-1}
      role="alert"
      aria-labelledby="auth-error-title"
      className="rounded-xl border border-danger/40 bg-danger-soft px-4 py-3 text-sm leading-normal focus-visible:ring-2 focus-visible:ring-danger"
    >
      <p id="auth-error-title" className="font-extrabold">
        {title}
      </p>
      <ul className="mt-2 grid gap-2">
        {items.map((item) => (
          <li key={`${item.id}-${item.message}`}>
            {item.id === "form" ? (
              <span className="font-bold text-danger">{item.message}</span>
            ) : (
              <a
                href={`#${item.id}`}
                className="font-bold text-danger underline-offset-4 hover:underline"
                onClick={(event) => {
                  event.preventDefault();
                  document.getElementById(item.id)?.focus();
                }}
              >
                {item.message}
              </a>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export const authPageClass = "mx-auto max-w-md px-4 pt-6 pb-8";
export const authFormClass = "grid gap-4 rounded-3xl border bg-card p-5 sm:p-6";
export const authTitleClass = "text-center text-xl font-black leading-snug sm:text-2xl";
export const authSubmitClass = "h-12 rounded-xl text-base font-extrabold";
export const authFooterClass = "border-t pt-4 text-center text-sm font-bold leading-normal";
