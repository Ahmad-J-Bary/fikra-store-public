// @ts-nocheck
import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, ChevronDown, FileDown, FileUp, LayoutGrid, List, MoreHorizontal, Package, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { finalUsd, type Availability, type Product, type ProductStatus } from "@/lib/mock";
import { cn } from "@/lib/utils";
import { ConfirmDialog, EmptyState, PriceBlock, ProductStatusBadge } from "@/components/kit";
import { ProductArt } from "@/components/store/ProductArt";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { NO_CATEGORY, DEFAULT_COLS, TABLE_COLS, TIER_FILTERS, EXPORT_COLS, DEFAULT_EXPORT_COLS, type ColKey, type TierFilter, type ExportCol } from "@/components/admin/products/products-shared";
import { QuickPrice } from "@/components/admin/products/QuickPrice";
export function Index_productsRow(props: Record<string, any>) {
  const { app, cols, dense, priceOpen, product, selected, setDeleting, setPanelDuplicate, setPanelOpen, setPanelProduct, setPriceOpen, setSelected, t } = props;
  return (
                      <tr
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
                        className={cn(
                          "cursor-pointer border-t hover:bg-surface-muted/50",
                          dense ? "text-xs" : "",
                        )}
                      >
                        <td className="px-2 py-1.5">
                          <Checkbox
                            aria-label={product.name[app.lang]}
                            checked={selected.includes(product.id)}
                            onCheckedChange={(checked) =>
                              setSelected((prev) =>
                                checked === true
                                  ? [...prev, product.id]
                                  : prev.filter((id) => id !== product.id),
                              )
                            }
                          />
                        </td>
                        {cols.image && (
                          <td className={cn("px-2", dense ? "py-1" : "py-2")}>
                            <button
                              type="button"
                              onClick={() => {
                                setPanelProduct(product);
                                setPanelDuplicate(false);
                                setPanelOpen(true);
                              }}
                              className="block size-10 shrink-0 overflow-hidden rounded-lg ring-1 ring-border/60"
                              aria-label={t("common.edit")}
                            >
                              <ProductArt
                                product={product}
                                className="size-full"
                                iconClass="size-4"
                              />
                            </button>
                          </td>
                        )}
                        {cols.name && (
                          <td className={cn("px-2 text-center", dense ? "py-1" : "py-2")}>
                            <div className="mx-auto min-w-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setPanelProduct(product);
                                  setPanelDuplicate(false);
                                  setPanelOpen(true);
                                }}
                                className="mx-auto line-clamp-2 text-center font-bold hover:underline"
                              >
                                {product.name[app.lang]}
                              </button>
                            </div>
                          </td>
                        )}
                        {cols.barcode && (
                          <td className="ltr-iso px-2 font-mono text-[11px] text-muted-foreground">
                            {product.barcode ?? "—"}
                          </td>
                        )}
                        {cols.category && (
                          <td className="px-2">
                            <Select
                              value={product.category || NO_CATEGORY}
                              onValueChange={(value) => {
                                app.setProductCategory(
                                  product.id,
                                  value === NO_CATEGORY ? "" : value,
                                );
                                toast.success(t("common.done"));
                              }}
                            >
                              <div className="mx-auto w-32">
                                <SelectTrigger
                                  className="h-8 w-full text-[11px]"
                                  aria-label={t("adminProducts.categoryInline")}
                                >
                                  <SelectValue />
                                </SelectTrigger>
                              </div>
                              <SelectContent>
                                <SelectItem value={NO_CATEGORY}>
                                  {t("adminProducts.noCategory")}
                                </SelectItem>
                                {app.categories.map((category) => (
                                  <SelectItem key={category.slug} value={category.slug}>
                                    {category.name[app.lang]}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </td>
                        )}
                        {cols.price && (
                          <td className="px-2">
                            <Popover
                              open={priceOpen === product.id}
                              onOpenChange={(open) => setPriceOpen(open ? product.id : null)}
                            >
                              <PopoverTrigger className="rounded-lg px-1.5 py-1 text-start hover:bg-muted">
                                <PriceBlock product={product} />
                                {(product.halfWholesalePrice != null ||
                                  product.wholesalePrice != null ||
                                  product.visibleToHalf === false ||
                                  product.visibleToWholesale === false) && (
                                  <span className="mt-0.5 flex flex-wrap gap-1 text-[10px]">
                                    {product.halfWholesalePrice != null && (
                                      <span className="rounded bg-secondary px-1 font-bold text-secondary-foreground">
                                        {t("adminProducts.halfShort")}{" "}
                                        <span className="ltr-iso">
                                          {app.money(product.halfWholesalePrice)}
                                        </span>
                                      </span>
                                    )}
                                    {product.wholesalePrice != null && (
                                      <span className="rounded bg-primary/10 px-1 font-bold text-primary">
                                        {t("adminProducts.wholesaleShort")}{" "}
                                        <span className="ltr-iso">
                                          {app.money(product.wholesalePrice)}
                                        </span>
                                      </span>
                                    )}
                                    {(product.visibleToHalf === false ||
                                      product.visibleToWholesale === false) && (
                                      <span className="rounded bg-warning-soft px-1 font-bold text-warning">
                                        {t("adminProducts.hiddenTierShort")}
                                      </span>
                                    )}
                                  </span>
                                )}
                              </PopoverTrigger>
                              <PopoverContent align="start" className="w-48">
                                <QuickPrice product={product} onClose={() => setPriceOpen(null)} />
                              </PopoverContent>
                            </Popover>
                          </td>
                        )}
                        {cols.availability && (
                          <td className="px-2">
                            <Select
                              value={product.availability}
                              onValueChange={(value) => {
                                app.setAvailability(product.id, value as Availability);
                                toast.success(t("common.done"));
                              }}
                            >
                              <div className="mx-auto w-32">
                                <SelectTrigger
                                  className="h-8 w-full text-[11px]"
                                  aria-label={t("adminProducts.availabilityInline")}
                                >
                                  <SelectValue />
                                </SelectTrigger>
                              </div>
                              <SelectContent>
                                {(["available", "limited", "soldout"] as Availability[]).map(
                                  (value) => (
                                    <SelectItem key={value} value={value}>
                                      {t(`status.${value}`)}
                                    </SelectItem>
                                  ),
                                )}
                              </SelectContent>
                            </Select>
                          </td>
                        )}
                        {cols.status && (
                          <td className="px-2">
                            <div className="flex items-center gap-1.5">
                              <Switch
                                checked={product.status === "active"}
                                onCheckedChange={(checked) =>
                                  app.setProductStatus(product.id, checked ? "active" : "draft")
                                }
                                aria-label={t(`status.${product.status}`)}
                              />
                              <span className="hidden text-[10px] text-muted-foreground lg:inline">
                                {t(`status.${product.status}`)}
                              </span>
                            </div>
                          </td>
                        )}
                        {cols.featured && (
                          <td className="px-2 text-center">
                            <button
                              type="button"
                              onClick={() => app.toggleFeatured(product.id)}
                              aria-pressed={product.featured}
                              aria-label={t("adminProducts.colFeatured")}
                              className={cn(
                                "grid size-8 place-items-center rounded-lg hover:bg-muted",
                                product.featured ? "text-warning" : "text-muted-foreground/50",
                              )}
                            >
                              <Star
                                className={cn("size-4", product.featured && "fill-current")}
                                aria-hidden
                              />
                            </button>
                          </td>
                        )}
                        {cols.updated && (
                          <td className="px-2 text-xs text-muted-foreground">
                            {app.date(product.updatedAt)}
                          </td>
                        )}
                        <td className="px-2">
                          <DropdownMenu>
                            <DropdownMenuTrigger
                              aria-label={t("common.more")}
                              className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-muted"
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
                                <Pencil className="size-4" aria-hidden />
                                {t("common.edit")}
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onSelect={() => {
                                  app.duplicateProduct(product.id);
                                  toast.success(t("adminProducts.duplicate"));
                                }}
                              >
                                {t("adminProducts.duplicate")}
                              </DropdownMenuItem>
                              <DropdownMenuItem asChild>
                                <Link to="/product/$" params={{ _splat: product.slug }}>
                                  {t("adminProducts.previewStore")}
                                </Link>
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                className="text-danger"
                                onSelect={() => window.setTimeout(() => setDeleting(product), 0)}
                              >
                                <Trash2 className="size-4" aria-hidden />
                                {t("common.delete")}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>
                      </tr>
  );
}
