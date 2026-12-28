// @ts-nocheck
import { MoreHorizontal } from "lucide-react";
import { Money } from "@/shared/kit";
import { discountPct, finalUsd, hasDiscount } from "@/shared/lib/mock";
import { ProductArt } from "@/modules/storefront/components/ProductArt";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";

export function ProductMobileCard(props: Record<string, any>) {
  const { app, list, setDeleting, setPanelDuplicate, setPanelOpen, setPanelProduct, t } = props;
  return (
    <ul className="mt-3 grid min-h-0 flex-1 content-start gap-2 overflow-y-auto md:hidden">
      {list.map((product) => {
        const discounted = hasDiscount(product);
        const pct = discountPct(product);
        return (
          <li
            key={product.id}
            onClick={(event) => {
              const target = event.target as HTMLElement;
              if (target.closest("button, a, input, select, [role='combobox'], [role='menuitem']"))
                return;
              setPanelProduct(product);
              setPanelDuplicate(false);
              setPanelOpen(true);
            }}
            className="cursor-pointer rounded-2xl border bg-card p-2.5"
          >
            <div className="flex min-h-16 items-center gap-2.5">
              <span className="size-16 shrink-0 overflow-hidden rounded-xl">
                <ProductArt product={product} className="size-full" iconClass="size-5" />
              </span>
              <div className="grid min-w-0 flex-1 content-center gap-0.5">
                <div className="flex min-w-0 flex-nowrap items-center gap-1.5">
                  <p
                    className="min-w-0 flex-1 truncate text-[11px] font-bold leading-tight"
                    title={product.name.ar}
                  >
                    {product.name.ar}
                  </p>
                  {discounted ? (
                    <span className="shrink-0 rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-extrabold text-accent-foreground">
                      <span className="ltr-iso tabular-nums">{pct}%</span>
                    </span>
                  ) : null}
                </div>
                <p className="flex flex-nowrap items-baseline gap-2 text-xs">
                  {discounted ? (
                    <span className="text-xs text-muted-foreground line-through decoration-current [&_*]:line-through">
                      <Money usd={product.priceUsd} currency="USD" />
                    </span>
                  ) : null}
                  <span className="font-bold tabular-nums">
                    <Money usd={finalUsd(product)} currency="USD" />
                  </span>
                </p>
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger
                  aria-label={t("common.more")}
                  className="grid size-9 shrink-0 self-center place-items-center rounded-lg text-muted-foreground hover:bg-muted"
                  onClick={(event) => event.stopPropagation()}
                >
                  <MoreHorizontal className="size-4" aria-hidden />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    onSelect={() => {
                      setPanelProduct(product);
                      setPanelDuplicate(false);
                      setPanelOpen(true);
                    }}
                  >
                    {t("common.edit")}
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => app.duplicateProduct(product.id)}>
                    {t("adminProducts.duplicate")}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="text-danger"
                    onSelect={() => window.setTimeout(() => setDeleting(product), 0)}
                  >
                    {t("common.delete")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
