import { createFileRoute, Link } from "@tanstack/react-router";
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
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useAdminPref } from "@/shared/lib/admin-prefs";
import { mediaUrl } from "@/shared/lib/api";
import { useApp } from "@/shared/lib/app-state";
import { exportTablePdf, type PdfCell } from "@/shared/lib/pdf-export";
import { finalUsd, type Availability, type Product, type ProductStatus } from "@/shared/lib/mock";
import { cn } from "@/shared/lib/utils";
import { AdminPage } from "@/modules/admin/AdminPage";
import { AdminSearch } from "@/modules/admin/AdminToolbar";
import { ConfirmDialog, EmptyState, PriceBlock, ProductStatusBadge } from "@/shared/kit";
import { ProductArt } from "@/modules/storefront/components/ProductArt";
import { ProductPanel } from "@/modules/admin/ProductPanel";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Checkbox } from "@/shared/ui/checkbox";
import { Switch } from "@/shared/ui/switch";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import {
  NO_CATEGORY,
  DEFAULT_COLS,
  TABLE_COLS,
  TIER_FILTERS,
  EXPORT_COLS,
  DEFAULT_EXPORT_COLS,
  COL_LABEL_KEYS,
  formatTablePrice,
  retailUsd,
  tierUsd,
  type ColKey,
  type TierFilter,
  type ExportCol,
} from "@/modules/admin/products/products-shared";
export function PdfDialog({
  open,
  onOpenChange,
  products,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  products: Product[];
}) {
  const app = useApp();
  const { t } = app;
  const [cols, setCols] = useState<Record<ExportCol, boolean>>({ ...DEFAULT_EXPORT_COLS });

  const [busy, setBusy] = useState(false);

  // Each time the dialog opens, the columns start again from the defaults.
  useEffect(() => {
    if (open) setCols({ ...DEFAULT_EXPORT_COLS });
  }, [open]);

  const labels: Record<ExportCol, string> = {
    image: t(COL_LABEL_KEYS.image),
    name: t(COL_LABEL_KEYS.name),
    barcode: t(COL_LABEL_KEYS.barcode),
    category: t(COL_LABEL_KEYS.category),
    price: t(COL_LABEL_KEYS.price),
    priceSyp: t(COL_LABEL_KEYS.priceSyp),
    halfUsd: t(COL_LABEL_KEYS.halfUsd),
    halfSyp: t(COL_LABEL_KEYS.halfSyp),
    wholesaleUsd: t(COL_LABEL_KEYS.wholesaleUsd),
    wholesaleSyp: t(COL_LABEL_KEYS.wholesaleSyp),
    availability: t(COL_LABEL_KEYS.availability),
    status: t(COL_LABEL_KEYS.status),
    featured: t(COL_LABEL_KEYS.featured),
    updated: t(COL_LABEL_KEYS.updated),
  };

  const cell = (product: Product, key: ExportCol): PdfCell => {
    switch (key) {
      case "image":
        return {
          kind: "image",
          image: mediaUrl(product.images?.[0]),
          hue: product.hues[0] ?? 140,
          hue2: product.hues[1] ?? (product.hues[0] ?? 140) + 40,
        };
      case "name":
        return {
          kind: "strong",
          text: product.name.ar || product.name.ar,
        };
      case "barcode":
        return { kind: "text", text: product.barcode ?? "—", mono: true };
      case "category":
        return { kind: "text", text: app.categoryName(product.category) || "—" };
      case "price":
        return { kind: "strong", text: formatTablePrice(retailUsd(product), "USD") };
      case "priceSyp":
        return { kind: "strong", text: formatTablePrice(retailUsd(product), "SYP") };
      case "halfUsd":
        return { kind: "text", text: formatTablePrice(tierUsd(product, "half"), "USD") };
      case "halfSyp":
        return { kind: "text", text: formatTablePrice(tierUsd(product, "half"), "SYP") };
      case "wholesaleUsd":
        return { kind: "text", text: formatTablePrice(tierUsd(product, "wholesale"), "USD") };
      case "wholesaleSyp":
        return { kind: "text", text: formatTablePrice(tierUsd(product, "wholesale"), "SYP") };
      case "availability":
        return {
          kind: "pill",
          text: t(`status.${product.availability}`),
          tone:
            product.availability === "available"
              ? "success"
              : product.availability === "limited"
                ? "warning"
                : "danger",
        };
      case "status":
        return {
          kind: "pill",
          text: t(`status.${product.status}`),
          tone: product.status === "active" ? "success" : "muted",
        };
      case "featured":
        return { kind: "center", text: product.featured ? "✓" : "—", muted: !product.featured };
      case "updated":
        return { kind: "text", text: app.date(product.updatedAt) };
    }
  };

  const chosen = EXPORT_COLS.filter((key) => cols[key]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("adminProducts.pdfTitle")}</DialogTitle>
          <DialogDescription>{t("adminProducts.pdfBody")}</DialogDescription>
        </DialogHeader>

        <div className="grid gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold">{t("adminProducts.pdfColumns")}</span>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setCols(
                    EXPORT_COLS.reduce(
                      (acc, key) => ({ ...acc, [key]: true }),
                      {} as Record<ExportCol, boolean>,
                    ),
                  )
                }
                className="min-h-8 rounded-lg border px-2 text-[11px] font-bold hover:bg-muted"
              >
                {t("adminProducts.pdfAll")}
              </button>
              <button
                type="button"
                onClick={() =>
                  setCols(
                    EXPORT_COLS.reduce(
                      (acc, key) => ({ ...acc, [key]: false }),
                      {} as Record<ExportCol, boolean>,
                    ),
                  )
                }
                className="min-h-8 rounded-lg border px-2 text-[11px] font-bold hover:bg-muted"
              >
                {t("adminProducts.pdfNone")}
              </button>
            </div>
          </div>
          <div className="grid gap-1 rounded-xl border p-2 sm:grid-cols-2">
            {EXPORT_COLS.map((key) => (
              <label key={key} className="flex min-h-9 items-center gap-2 text-xs font-bold">
                <Checkbox
                  checked={cols[key]}
                  onCheckedChange={(checked) =>
                    setCols((prev) => ({ ...prev, [key]: checked === true }))
                  }
                />
                {labels[key]}
              </label>
            ))}
          </div>
          <p className="text-[11px] text-muted-foreground">{t("adminProducts.pdfHint")}</p>
          <p className="text-xs font-bold">
            <span className="ltr-iso">{products.length}</span> {t("adminProducts.pdfCount")}
          </p>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t("common.cancel")}
          </Button>
          <Button
            disabled={chosen.length === 0 || busy}
            onClick={async () => {
              setBusy(true);
              try {
                await exportTablePdf({
                  title: t("adminProducts.title"),
                  dir: app.isRtl ? "rtl" : "ltr",
                  head: chosen.map((key) => labels[key]),
                  rows: products.map((product) => chosen.map((key) => cell(product, key))),
                  pageLabel: (page, total) => t("adminProducts.pdfPageOf", { page, total }),
                  fileName: "fikra-products.pdf",
                });
                onOpenChange(false);
              } catch {
                toast.error(t("common.error"));
              } finally {
                setBusy(false);
              }
            }}
          >
            <FileDown className="size-4" aria-hidden />
            {busy ? t("adminProducts.pdfBuilding") : t("adminProducts.pdfExport")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
