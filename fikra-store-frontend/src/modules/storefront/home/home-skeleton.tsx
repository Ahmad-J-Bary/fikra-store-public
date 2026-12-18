import { ProductGridSkeleton, Skeleton } from "@/shared/kit";

export function HomeSkeleton() {
  return (
    <div className="mx-auto grid max-w-7xl gap-10 px-4 pt-5">
      <Skeleton className="h-72 w-full rounded-[2rem] md:h-80" />
      <div className="grid grid-cols-3 gap-2 md:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-2xl" />
        ))}
      </div>
      <ProductGridSkeleton count={4} />
    </div>
  );
}

