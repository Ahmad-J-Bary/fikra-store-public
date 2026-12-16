// @ts-nocheck
import {
  Check,
  ChevronDown,
  FileDown,
  FileUp,
  LayoutGrid,
  List,
  MoreHorizontal,
  Package,
  Pencil,
  Plus,
  Star,
  Trash2,
} from "lucide-react";
import { ConfirmDialog, EmptyState, PriceBlock, ProductStatusBadge } from "@/components/kit";
import { ProductArt } from "@/components/store/ProductArt";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function Index_productsMobile(props: Record<string, any>) {
  const { app, list, setDeleting, setPanelDuplicate, setPanelOpen, setPanelProduct, t } = props;
  return (
              <ul className="mt-3 grid min-h-0 flex-1 content-start gap-2 overflow-y-auto md:hidden">
                {list.map((product) => (
                  <li
                    key={product.id}
                    onClick={(event) => {
                      const target = event.target as HTMLElement;
                      if (
                        target.closest(
                          "button, a, input, select, [role='combobox'], [role='menuitem']",
                        )
                      )
                        return;
                      setPanelProduct(product);
                      setPanelDuplicate(false);
                      setPanelOpen(true);
                    }}
                    className="cursor-pointer rounded-2xl border bg-card p-2.5"
                  >
                    <div className="flex gap-2.5">
                      <span className="size-16 shrink-0 overflow-hidden rounded-xl">
                        <ProductArt product={product} className="size-full" iconClass="size-5" />
                      </span>
                      <div className="grid min-w-0 flex-1 gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setPanelProduct(product);
                            setPanelDuplicate(false);
                            setPanelOpen(true);
                          }}
                          className="line-clamp-2 text-start text-sm font-bold"
                        >
                          {product.name[app.lang]}
                        </button>
                        <PriceBlock product={product} />
                        <div className="flex flex-wrap items-center gap-1.5">
                          <ProductStatusBadge status={product.status} />
                          <span className="text-[10px] text-muted-foreground">
                            {t(`status.${product.availability}`)}
                          </span>
                        </div>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          aria-label={t("common.more")}
                          className="grid size-9 shrink-0 self-start place-items-center rounded-lg text-muted-foreground hover:bg-muted"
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
                ))}
              </ul>

  );
}
