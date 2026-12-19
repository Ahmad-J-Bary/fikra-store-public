import type { FormEvent } from "react";
import { cn } from "@fikra/utils";

export function SearchField({
  value,
  onChange,
  onSubmit,
  placeholder,
  label,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: (value: string) => void;
  placeholder: string;
  label: string;
  className?: string;
}) {
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit?.(value);
  };

  return (
    <form role="search" className={cn("relative", className)} onSubmit={submit}>
      <label className="sr-only" htmlFor="fikra-search">
        {label}
      </label>
      <input
        id="fikra-search"
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 w-full rounded-xl border border-transparent bg-surface-muted px-3 text-sm outline-none placeholder:text-muted-foreground"
      />
    </form>
  );
}
