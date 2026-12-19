import { Minus, Plus } from "lucide-react";
import { cn } from "@fikra/utils";

export function QtyStepper({
  value,
  onChange,
  max,
  compact,
}: {
  value: number;
  onChange: (next: number) => void;
  max?: number;
  compact?: boolean;
}) {
  const dec = () => onChange(Math.max(1, value - 1));
  const inc = () => onChange(max === undefined ? value + 1 : Math.min(max, value + 1));
  return (
    <div className="inline-flex items-center gap-1 rounded-xl border bg-surface p-1">
      <button
        type="button"
        onClick={dec}
        disabled={value <= 1}
        aria-label="-"
        className={cn(
          "grid place-items-center rounded-lg transition hover:bg-muted disabled:opacity-40",
          compact ? "size-8" : "size-9",
        )}
      >
        <Minus className="size-4" />
      </button>
      <output className="ltr-iso min-w-8 text-center text-sm font-extrabold">{value}</output>
      <button
        type="button"
        onClick={inc}
        disabled={max !== undefined && value >= max}
        aria-label="+"
        className={cn(
          "grid place-items-center rounded-lg transition hover:bg-muted disabled:opacity-40",
          compact ? "size-8" : "size-9",
        )}
      >
        <Plus className="size-4" />
      </button>
    </div>
  );
}
