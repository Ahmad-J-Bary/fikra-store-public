import { cn } from "@fikra/utils";

export function PulseSkeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("skeleton rounded-xl", className)} />;
}
