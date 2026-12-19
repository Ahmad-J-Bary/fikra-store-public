import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "../atoms/button.tsx";

export function ErrorState({
  title,
  body,
  retryLabel,
  onRetry,
}: {
  title: string;
  body: string;
  retryLabel: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-danger/30 bg-danger-soft/50 px-6 py-12 text-center"
    >
      <AlertTriangle className="size-7 text-danger" />
      <p className="font-extrabold text-danger">{title}</p>
      <p className="max-w-sm text-sm text-muted-foreground">{body}</p>
      <Button variant="outline" onClick={onRetry ?? (() => window.location.reload())}>
        <RotateCcw className="size-4" />
        {retryLabel}
      </Button>
    </div>
  );
}
