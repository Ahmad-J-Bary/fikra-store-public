import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";

export function CopyChip({
  value,
  label,
  copiedLabel,
  errorLabel,
}: {
  value: string;
  label: string;
  copiedLabel: string;
  errorLabel: string;
}) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success(copiedLabel);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      toast.error(errorLabel);
    }
  };
  return (
    <button
      type="button"
      onClick={() => void copy()}
      className="inline-flex min-h-11 items-center gap-2 rounded-xl border bg-surface px-3 text-sm font-bold transition hover:bg-muted"
      aria-label={`${label}: ${value}`}
    >
      <span className="ltr-iso">{value}</span>
      {copied ? (
        <Check className="size-4 text-success" />
      ) : (
        <Copy className="size-4 text-muted-foreground" />
      )}
    </button>
  );
}
