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
import { useAdminPref } from "@/lib/admin-prefs";
import { mediaUrl } from "@/lib/api";
import { useApp } from "@/lib/app-state";
import { exportTablePdf, type PdfCell } from "@/lib/pdf-export";
import { finalUsd, type Availability, type Product, type ProductStatus } from "@/lib/mock";
import { cn } from "@/lib/utils";
import { AdminPage } from "@/components/admin/AdminPage";
import { AdminSearch } from "@/components/admin/AdminToolbar";
import { ConfirmDialog, EmptyState, PriceBlock, ProductStatusBadge } from "@/components/kit";
import { ProductArt } from "@/components/store/ProductArt";
import { ProductPanel } from "@/components/admin/ProductPanel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { matchesTier, NO_CATEGORY, DEFAULT_COLS, TABLE_COLS, TIER_FILTERS, EXPORT_COLS, DEFAULT_EXPORT_COLS, type ColKey, type TierFilter, type ExportCol } from "@/components/admin/products/products-shared";
import { QuickPrice } from "@/components/admin/products/QuickPrice";
import { CsvDialog } from "@/components/admin/products/CsvDialog";
import { BulkBar } from "@/components/admin/products/BulkBar";
import { PdfDialog } from "@/components/admin/products/PdfDialog";
import { ProductsActions, ProductsToolbar } from "@/components/admin/products/ProductsChrome";
import { Index_productsPart1 } from "@/components/admin/parts/index_products/index_productsPart1";
import { Index_productsPart2 } from "@/components/admin/parts/index_products/index_productsPart2";
import { Index_productsPart3 } from "@/components/admin/parts/index_products/index_productsPart3";
export const Route = createFileRoute("/admin/products/")({
  validateSearch: (search: Record<string, unknown>): { status?: ProductStatus } => {
    const status = search["status"];
    return status === "draft" || status === "active" || status === "unpublished" ? { status } : {};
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
  const [priceOpen, setPriceOpen] = useState<string | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelProduct, setPanelProduct] = useState<Product | null>(null);
  const [panelDuplicate, setPanelDuplicate] = useState(false);

  // The table columns stay as the admin left them after a new sign-in.
  const [cols, setCols] = useAdminPref<Record<ColKey, boolean>>("products.columns", DEFAULT_COLS);

  // A link from the dashboard can ask for one status; keep it and clear the URL.
  useEffect(() => {
    if (!status) return;
    setStatusFilter(status);
    void navigate({ to: "/admin/products", search: {} });
  }, [status, navigate, setStatusFilter]);

  const [backup, setBackup] = useState<Product[] | null>(null);
  const snapshot = () => setBackup(app.products.map((product) => ({ ...product })));
  const restore = () => {
    if (backup) backup.forEach((product) => app.saveProduct(product));
    setBackup(null);
  };

  const list = useMemo(
    () =>
      app.products
        .filter((product) => (statusFilter === "all" ? true : product.status === statusFilter))
        .filter((product) =>
          availability === "all" ? true : product.availability === availability,
        )
        .filter((product) =>
          categoryFilter === "all" ? true : product.category === categoryFilter,
        )
        .filter((product) => matchesTier(product, tierFilter))
        .filter((product) => {
          if (!q.trim()) return true;
          const needle = q.trim().toLowerCase();
          return (
            product.name[app.lang].toLowerCase().includes(needle) ||
            product.name.ar.includes(needle) ||
            (product.barcode ?? "").toLowerCase().includes(needle)
          );
        }),
    [app.products, app.lang, availability, categoryFilter, tierFilter, q, statusFilter],
  );

  const allSelected = list.length > 0 && list.every((product) => selected.includes(product.id));

  return (
    <AdminPage
      title={t("adminProducts.title")}
      navCollapsed={panelOpen}
      actions={<ProductsActions {...{ panelOpen, setCsvOpen, setPdfOpen, setPanelOpen, setPanelProduct, setPanelDuplicate, t }} />}
      toolbar={<ProductsToolbar {...{ app, availability, categoryFilter, cols, colsOpen, dense, q, setAvailability, setCategoryFilter, setCols, setColsOpen, setDense, setQ, setStatusFilter, setTierFilter, setView, statusFilter, t, tierFilter, view }} />}
    >
      <Index_productsPart3 {...{ allSelected, app, cols, csvOpen, deleting, dense, list, panelDuplicate, panelOpen, panelProduct, pdfOpen, priceOpen, q, restore, selected, setCsvOpen, setDeleting, setPanelDuplicate, setPanelOpen, setPanelProduct, setPdfOpen, setPriceOpen, setSelected, snapshot, t, view }} />
    </AdminPage>
  );
}
