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
        "reveal group relative flex flex-col overflow-hidden rounded-3xl border bg-card shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-lift motion-reduce:transform-none",
        className,
      )}
    >
      <div className="relative">
        {media}
        <div className="pointer-events-none absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          <div className="flex flex-col gap-1">
            {discountLabel ? (
              <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-black text-primary-foreground">
                <span className="ltr-iso">{discountLabel}</span>
              </span>
            ) : null}
            {newLabel ? (
              <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-black text-accent-foreground">
                {newLabel}
              </span>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onToggleFavorite}
            aria-pressed={favorite}
            aria-label={favoriteLabel}
            className="pointer-events-auto grid size-10 place-items-center rounded-full border border-border/60 bg-card/90 backdrop-blur-sm transition hover:bg-card"
          >
            <Heart className={cn("size-4.5", favorite && "fill-danger text-danger")} aria-hidden />
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-3 sm:p-4">
        {availability}
        {title}
        <div className="mt-auto grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2 pt-1">
          {price}
          <button
            type="button"
            disabled={addDisabled}
            title={addTitle}
            onClick={onAdd}
            aria-label={addLabel}
            className="grid size-11 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground"
          >
            <Plus className="size-5" aria-hidden />
          </button>
        </div>
      </div>
    </article>
  );
}
