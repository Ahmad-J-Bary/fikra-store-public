import type { ReactNode } from "react";
import { Heart, Plus } from "lucide-react";
import { cn } from "@fikra/utils";

export function ProductCard({
  className,
  media,
  discountLabel,
  newLabel,
  favorite,
  favoriteLabel,
  onToggleFavorite,
  availability,
  title,
  price,
  addDisabled,
  addTitle,
  addLabel,
  onAdd,
}: {
  className?: string;
  media: ReactNode;
  discountLabel?: string;
  newLabel?: string;
  favorite: boolean;
  favoriteLabel: string;
  onToggleFavorite: () => void;
  availability: ReactNode;
  title: ReactNode;
  price: ReactNode;
  addDisabled: boolean;
  addTitle: string;
  addLabel: string;
  onAdd: () => void;
}) {
  return (
    <article
      className={cn(
        "reveal group relative flex flex-col self-start overflow-hidden rounded-[1.4rem] border border-border/60 bg-card shadow-[0_1px_2px_rgb(0_0_0/0.04),0_10px_24px_-20px_rgb(0_0_0/0.25)] transition duration-300 hover:-translate-y-1 hover:border-border hover:shadow-[0_22px_44px_-24px_rgb(0_0_0/0.38)] motion-reduce:hover:translate-y-0",
        className,
      )}
    >
      <div className="relative overflow-hidden">
        {media}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-[linear-gradient(to_top,rgb(0_0_0/0.16),transparent)]"
        />
        <div className="pointer-events-none absolute inset-2.5 flex items-start justify-between gap-2">
          <div className="flex flex-col items-start gap-1">
            {discountLabel ? (
              <span className="rounded-full bg-primary px-2 py-1 text-[10px] font-extrabold leading-none text-primary-foreground shadow-sm backdrop-blur-sm">
                <span className="ltr-iso">{discountLabel}</span>
              </span>
            ) : null}
            {newLabel ? (
              <span className="rounded-full bg-card/85 px-2 py-1 text-[10px] font-extrabold leading-none text-foreground shadow-sm ring-1 ring-border/50 backdrop-blur-md">
                {newLabel}
              </span>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onToggleFavorite}
            aria-pressed={favorite}
            aria-label={favoriteLabel}
            className="pointer-events-auto grid size-8.5 place-items-center rounded-full bg-card/80 shadow-sm ring-1 ring-border/50 backdrop-blur-md transition hover:scale-105 hover:bg-card active:scale-95"
          >
            <Heart className={cn("size-4", favorite && "fill-danger text-danger")} aria-hidden />
          </button>
        </div>
        {availability ? (
          <div className="pointer-events-none absolute inset-x-2.5 bottom-2.5 flex justify-start">
            {availability}
          </div>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-3 sm:px-3.5 sm:py-3">
        {title}
        <div className="flex items-center justify-between gap-2">
          {price}
          <button
            type="button"
            disabled={addDisabled}
            title={addTitle}
            onClick={onAdd}
            aria-label={addLabel}
            className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground shadow-sm transition hover:bg-primary-hover hover:shadow-md active:scale-95 disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground disabled:shadow-none"
          >
            <Plus className="size-4.5" aria-hidden />
          </button>
        </div>
      </div>
    </article>
  );
}
