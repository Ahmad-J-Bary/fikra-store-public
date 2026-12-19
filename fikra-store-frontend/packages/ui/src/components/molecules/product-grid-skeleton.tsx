import { PulseSkeleton } from "../atoms/pulse-skeleton.tsx";

export function ProductGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="overflow-hidden rounded-3xl border bg-surface p-0">
          <PulseSkeleton className="aspect-square w-full rounded-none" />
          <div className="grid gap-2 p-4">
            <PulseSkeleton className="h-3 w-16" />
            <PulseSkeleton className="h-4 w-full" />
            <PulseSkeleton className="h-4 w-2/3" />
            <PulseSkeleton className="h-8 w-24" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function RowsSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="grid gap-2">
      {Array.from({ length: rows }).map((_, i) => (
        <PulseSkeleton key={i} className="h-14 w-full rounded-2xl" />
      ))}
    </div>
  );
}
