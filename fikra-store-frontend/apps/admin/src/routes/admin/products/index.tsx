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
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRegisterAdminMobileFab } from "@/modules/admin/shell/admin-mobile-fab";
import { toast } from "sonner";
import { useAdminPref } from "@/shared/lib/admin-prefs";
import { mediaUrl } from "@/shared/lib/api";
import { useApp } from "@/shared/lib/app-state";
import { downloadXlsx } from "@/shared/lib/excel-export";
import { exportTablePdf, type PdfCell } from "@/shared/lib/pdf-export";
import { finalUsd, type Availability, type Product, type ProductStatus } from "@/shared/lib/mock";
import { cn } from "@/shared/lib/utils";
import { AdminPage } from "@/modules/admin/AdminPage";
import { ConfirmDialog, EmptyState, PriceBlock, ProductStatusBadge } from "@/shared/kit";
import { ProductArt } from "@/shared/brand/ProductArt";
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
  matchesTier,
  columnsForFilters,
  columnLockedByFilters,
  TIER_SYP_COL,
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
import { QuickPrice } from "@/modules/admin/products/QuickPrice";
import { CsvDialog } from "@/modules/admin/products/CsvDialog";
import { BulkBar } from "@/modules/admin/products/BulkBar";
import { PdfDialog } from "@/modules/admin/products/PdfDialog";
import { ProductsActions, ProductsToolbar } from "@/modules/admin/products/ProductsChrome";
import { ProductList } from "@/modules/admin/catalog/product-list";
import { ProductDialogs } from "@/modules/admin/catalog/product-dialogs";
import { ProductWorkspace } from "@/modules/admin/catalog/product-workspace";
export const Route = createFileRoute("/admin/products/")({
  validateSearch: (search: Record<string, unknown>): { status?: ProductStatus } => {
    const status = search["status"];
    if (status === "unpublished") return { status: "draft" };
    return status === "draft" || status === "active" ? { status } : {};
  },
  head: () => ({ meta: [{ title: "المنتجات | إدارة المتجر" }] }),
  component: AdminProducts,
});

function AdminProducts() {
  const app = useApp();
  const { t } = app;
  const { status } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [q, setQ] = useState("");
  const [view, setView] = useState<"table" | "grid">("table");
  const [dense, setDense] = useState(false);
  const [colsOpen, setColsOpen] = useState(false);
  const [csvOpen, setCsvOpen] = useState(false);
  const [pdfOpen, setPdfOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useAdminPref<string>("products.category", "all");
  const [tierFilter, setTierFilter] = useAdminPref<TierFilter>("products.tier", "all");
  const [statusFilter, setStatusFilter] = useAdminPref<ProductStatus | "all">(
    "products.status",
    status ?? "all",
  );
  const [selected, setSelected] = useState<string[]>([]);
  const [deleting, setDeleting] = useState<Product | null>(null);
  const [availability, setAvailability] = useAdminPref<Availability | "all">(
    "products.availability",
    "all",
  );
  const [featuredFilter, setFeaturedFilter] = useAdminPref<"all" | "featured" | "plain">(
    "products.featured",
    "all",
  );
  const [priceOpen, setPriceOpen] = useState<string | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelProduct, setPanelProduct] = useState<Product | null>(null);
  const [panelDuplicate, setPanelDuplicate] = useState(false);

  const openNewProduct = useCallback(() => {
    setPanelProduct(null);
    setPanelDuplicate(false);
    setPanelOpen(true);
  }, []);

  useRegisterAdminMobileFab(openNewProduct, t("adminProducts.add"));

  // The table columns stay as the admin left them after a new sign-in.
  const [cols, setCols] = useAdminPref<Record<ColKey, boolean>>("products.columns", DEFAULT_COLS);
  // The filtered tier starts with its dollar column. The lira column is optional.
  const [tierSyp, setTierSyp] = useState(false);

  // A link from the dashboard can ask for one status; keep it and clear the URL.
  useEffect(() => {
    if (!status) return;
    setStatusFilter(status === "unpublished" ? "draft" : status);
    void navigate({ to: "/admin/products", search: {} });
  }, [status, navigate, setStatusFilter]);

  // A saved "unpublished" choice is the same filter as draft.
  useEffect(() => {
    if (statusFilter === "unpublished") setStatusFilter("draft");
  }, [statusFilter, setStatusFilter]);

  useEffect(() => {
    setTierSyp(false);
  }, [tierFilter]);

  const [backup, setBackup] = useState<Product[] | null>(null);
  const snapshot = () => setBackup(app.products.map((product) => ({ ...product })));
  const restore = () => {
    if (backup) backup.forEach((product) => app.saveProduct(product));
    setBackup(null);
  };

  const list = useMemo(
    () =>
      app.products
        .filter((product) => {
          if (statusFilter === "all") return true;
          const wanted = statusFilter === "unpublished" ? "draft" : statusFilter;
          const current = product.status === "unpublished" ? "draft" : product.status;
          return current === wanted;
        })
        .filter((product) =>
          availability === "all" ? true : product.availability === availability,
        )
        .filter((product) =>
          categoryFilter === "all" ? true : product.category === categoryFilter,
        )
        .filter((product) => matchesTier(product, tierFilter))
        .filter((product) => {
          if (featuredFilter === "featured") return product.featured === true;
          if (featuredFilter === "plain") return product.featured !== true;
          return true;
        })
        .filter((product) => {
          if (!q.trim()) return true;
          const needle = q.trim().toLowerCase();
          return (
            product.name.ar.toLowerCase().includes(needle) ||
            product.name.ar.includes(needle) ||
            (product.barcode ?? "").toLowerCase().includes(needle)
          );
        }),
    [
      app.products,
      app.lang,
      availability,
      categoryFilter,
      featuredFilter,
      tierFilter,
      q,
      statusFilter,
    ],
  );

  const allSelected = list.length > 0 && list.every((product) => selected.includes(product.id));
  const columnFilters = useMemo(
    () => ({ categoryFilter, tierFilter, availability, statusFilter, featuredFilter, tierSyp }),
    [categoryFilter, tierFilter, availability, statusFilter, featuredFilter, tierSyp],
  );
  const shownCols = useMemo(() => columnsForFilters(cols, columnFilters), [cols, columnFilters]);
  const [compact, setCompact] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 1023px)");
    const sync = () => setCompact(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  const exportExcel = () => {
    const keys = TABLE_COLS.filter((key) => key !== "image");
    downloadXlsx({
      fileName: "fikra-products.xlsx",
      sheetName: t("adminProducts.title"),
      rtl: app.isRtl,
      headers: keys.map((key) => t(COL_LABEL_KEYS[key])),
      rows: list.map((product) =>
        keys.map((key) => {
          switch (key) {
            case "name":
              return product.name.ar;
            case "barcode":
              return product.barcode ?? "";
            case "category":
              return app.categoryName(product.category) || "";
            case "price":
              return formatTablePrice(retailUsd(product), "USD");
            case "priceSyp":
              return formatTablePrice(retailUsd(product), "SYP");
            case "halfUsd":
              return formatTablePrice(tierUsd(product, "half"), "USD");
            case "halfSyp":
              return formatTablePrice(tierUsd(product, "half"), "SYP");
            case "wholesaleUsd":
              return formatTablePrice(tierUsd(product, "wholesale"), "USD");
            case "wholesaleSyp":
              return formatTablePrice(tierUsd(product, "wholesale"), "SYP");
            case "availability":
              return t(`status.${product.availability}`);
            case "status":
              return t(`status.${product.status === "unpublished" ? "draft" : product.status}`);
            case "featured":
              return product.featured ? t("common.yes") : "";
            case "updated":
              return app.date(product.updatedAt);
            default:
              return "";
          }
        }),
      ),
    });
    toast.success(t("adminProducts.excelDone"));
  };
  const lockedCols = useMemo(() => {
    const locked = {} as Record<ColKey, boolean>;
    for (const key of TABLE_COLS) locked[key] = columnLockedByFilters(key, columnFilters);
    return locked;
  }, [columnFilters]);

  const setPickerCols = (
    next: Record<ColKey, boolean> | ((prev: Record<ColKey, boolean>) => Record<ColKey, boolean>),
  ) => {
    const resolved = typeof next === "function" ? next(shownCols) : next;
    if (tierFilter !== "all") setTierSyp(resolved[TIER_SYP_COL[tierFilter]] === true);
    setCols((prev) => {
      const merged = { ...prev };
      for (const key of TABLE_COLS) {
        if (columnLockedByFilters(key, columnFilters)) continue;
        if (tierFilter !== "all" && key === TIER_SYP_COL[tierFilter]) continue;
        merged[key] = resolved[key] === true;
      }
      return merged;
    });
  };

  const activeFilterCount =
    (statusFilter !== "all" ? 1 : 0) +
    (categoryFilter !== "all" ? 1 : 0) +
    (availability !== "all" ? 1 : 0) +
    (tierFilter !== "all" ? 1 : 0) +
    (featuredFilter !== "all" ? 1 : 0);
  const clearFilters = () => {
    setStatusFilter("all");
    setCategoryFilter("all");
    setAvailability("all");
    setTierFilter("all");
    setFeaturedFilter("all");
  };

  return (
    <AdminPage
      title={t("adminProducts.title")}
      navCollapsed={panelOpen}
      activeFilterCount={activeFilterCount}
      onClearFilters={clearFilters}
      actions={
        <ProductsActions
          {...{
            onExportExcel: exportExcel,
            panelOpen,
            setCsvOpen,
            setPdfOpen,
            setPanelOpen,
            setPanelProduct,
            setPanelDuplicate,
            t,
          }}
        />
      }
      search={{ value: q, onChange: setQ, placeholder: t("adminProducts.search") }}
      toolbar={
        <ProductsToolbar
          {...{
            app,
            availability,
            categoryFilter,
            featuredFilter,
            cols: shownCols,
            lockedCols,
            colsOpen,
            dense,
            setAvailability,
            setCategoryFilter,
            setFeaturedFilter,
            setCols: setPickerCols,
            setColsOpen,
            setDense,
            setStatusFilter,
            setTierFilter,
            setView,
            statusFilter,
            t,
            tierFilter,
            view,
          }}
        />
      }
    >
      <ProductWorkspace
        {...{
          allSelected,
          app,
          cols: shownCols,
          csvOpen,
          deleting,
          dense,
          list,
          panelDuplicate,
          panelOpen,
          panelProduct,
          pdfOpen,
          priceOpen,
          q,
          restore,
          selected,
          setCsvOpen,
          setDeleting,
          setPanelDuplicate,
          setPanelOpen,
          setPanelProduct,
          setPdfOpen,
          setPriceOpen,
          setSelected,
          snapshot,
          t,
          view: compact ? "table" : view,
        }}
      />
    </AdminPage>
  );
}
