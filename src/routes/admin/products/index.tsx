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

export const Route = createFileRoute("/admin/products/")({
  validateSearch: (search: Record<string, unknown>): { status?: ProductStatus } => {
    const status = search["status"];
    return status === "draft" || status === "active" || status === "unpublished" ? { status } : {};
  },
  head: () => ({ meta: [{ title: "المنتجات | إدارة المتجر" }] }),
  component: AdminProducts,
});

type ColKey =
  | "image"
  | "name"
  | "barcode"
  | "category"
  | "price"
  | "availability"
  | "status"
  | "featured"
  | "updated";

/** Admin-only filter on the wholesale prices and who may see the product. */
type TierFilter = "all" | "retail" | "half" | "wholesale";

/** A product may have no category. Radix Select needs a real value for that row. */
const NO_CATEGORY = "__none__";

const DEFAULT_COLS: Record<ColKey, boolean> = {
  image: true,
  name: true,
  barcode: true,
  category: true,
  price: true,
  availability: true,
  status: true,
  featured: true,
  updated: false,
};

/** Same order as the table columns, so the selector reads the same way. */
const TABLE_COLS: ColKey[] = [
  "image",
  "name",
  "barcode",
  "category",
  "price",
  "availability",
  "status",
  "featured",
  "updated",
];

const TIER_FILTERS: { value: TierFilter; key: string }[] = [
  { value: "all", key: "adminProducts.tierAll" },
  { value: "retail", key: "adminProducts.tierRetail" },
  { value: "half", key: "adminProducts.tierHalf" },
  { value: "wholesale", key: "adminProducts.tierWholesale" },
];

const matchesTier = (product: Product, filter: TierFilter): boolean => {
  switch (filter) {
    case "retail":
      return product.visibleToRetail !== false;
    case "half":
      return product.visibleToHalf !== false;
    case "wholesale":
      return product.visibleToWholesale !== false;
    default:
      return true;
  }
};

type ExportCol =
  | "image"
  | "name"
  | "barcode"
  | "category"
  | "price"
  | "availability"
  | "status"
  | "featured"
  | "updated";

const EXPORT_COLS: ExportCol[] = [
  "image",
  "name",
  "barcode",
  "category",
  "price",
  "availability",
  "status",
  "featured",
  "updated",
];

const DEFAULT_EXPORT_COLS: Record<ExportCol, boolean> = {
  image: true,
  name: true,
  barcode: false,
  category: false,
  price: true,
  availability: false,
  status: false,
  featured: false,
  updated: false,
};

function QuickPrice({ product, onClose }: { product: Product; onClose: () => void }) {
  const app = useApp();
  const [value, setValue] = useState(String(product.priceUsd));
  return (
    <div className="grid gap-2">
      <p className="text-xs font-bold">{app.t("editor.basePrice")}</p>
      <Input
        value={value}
        onChange={(event) => setValue(event.target.value.replace(/[^\d.]/g, ""))}
        inputMode="decimal"
        className="ltr-iso h-10"
        aria-label={app.t("editor.basePrice")}
      />
      <Button
        onClick={() => {
          const next = Number(value);
          if (!Number.isFinite(next) || next <= 0) {
            toast.error(app.t("common.error"));
            return;
          }
          app.setProductPrice(product.id, next);
          toast.success(app.t("common.done"));
          onClose();
        }}
        className="h-10 rounded-lg"
      >
        {app.t("common.save")}
      </Button>
    </div>
  );
}

function CsvDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const app = useApp();
  const { t } = app;
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const rows = [
    { line: "airbeat-pro-2", name: "سماعات AirBeat Mini", price: "33", valid: true },
    { line: "watch-lite", name: "ساعة Lite", price: "27", valid: true },
    { line: "cable-short", name: "كابل قصير", price: "abc", valid: false },
    { line: "desk-lamp", name: "مصباح مكتب", price: "18", valid: true },
  ];
  const valid = rows.filter((row) => row.valid).length;
  const skipped = rows.length - valid;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) setStep(1);
      }}
    >
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("adminProducts.csvTitle")}</DialogTitle>
        </DialogHeader>

        {step === 1 && (
          <div className="grid gap-3">
            <button
              type="button"
              className="grid justify-items-center gap-2 rounded-2xl border border-dashed bg-surface-muted/60 px-4 py-8 text-center hover:bg-surface-muted"
              onClick={() => setStep(2)}
            >
              <FileUp className="size-7 text-muted-foreground" aria-hidden />
              <span className="text-sm font-bold">{t("adminProducts.csvDrop")}</span>
              <span className="text-xs text-muted-foreground">.csv</span>
            </button>
            <Button variant="outline" onClick={() => setStep(2)} className="h-11 rounded-xl">
              {t("adminProducts.csvDownload")}
            </Button>
          </div>
        )}

        {step === 2 && (
          <div className="overflow-x-auto rounded-xl border">
            <table className="admin-table w-full text-sm">
              <thead className="bg-surface-muted text-xs text-muted-foreground">
                <tr>
                  {[
                    "CSV: name",
                    "CSV: price",
                    t("editor.category"),
                    t("adminProducts.colAvailability"),
                  ].map((label) => (
                    <th key={label} className="px-3 py-2 text-start font-bold">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[
                  ["product_name", "audio"],
                  ["price_usd", "SYP"],
                  ["category", "available"],
                  ["—", "—"],
                ].map((row) => (
                  <tr key={row[0]} className="border-t">
                    <td className="px-3 py-2 font-bold">{row[0]}</td>
                    <td className="px-3 py-2 text-muted-foreground">{row[1]}</td>
                    <td className="px-3 py-2 text-muted-foreground">
                      {row[0] === "category" ? "audio" : "—"}
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">
                      {row[0] === "category" ? "available" : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {step === 3 && (
          <div className="grid gap-2">
            <div className="flex flex-wrap gap-2 text-xs font-bold">
              <span className="rounded-full bg-success-soft px-2.5 py-1 text-success">
                {valid} {t("adminProducts.csvValid")}
              </span>
              <span className="rounded-full bg-warning-soft px-2.5 py-1 text-warning">
                {skipped} {t("adminProducts.csvSkipped")}
              </span>
            </div>
            <div className="overflow-x-auto rounded-xl border">
              <table className="admin-table w-full text-sm">
                <thead className="bg-surface-muted text-xs text-muted-foreground">
                  <tr>
                    {["#", t("editor.name"), t("editor.basePrice"), t("common.status")].map(
                      (label) => (
                        <th key={label} className="px-3 py-2 text-start font-bold">
                          {label}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, index) => (
                    <tr key={row.line} className="border-t">
                      <td className="ltr-iso px-3 py-2">{index + 1}</td>
                      <td className="px-3 py-2">{row.name}</td>
                      <td className="ltr-iso px-3 py-2">{row.price}</td>
                      <td className="px-3 py-2">
                        {row.valid ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-success">
                            <Check className="size-3.5" aria-hidden />
                            {t("common.done")}
                          </span>
                        ) : (
                          <span className="text-xs font-bold text-danger">
                            {t("editor.discountError")}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="grid justify-items-center gap-2 rounded-2xl bg-success-soft p-6 text-center">
            <span className="grid size-12 place-items-center rounded-full bg-success text-on-success">
              <Check className="size-6" aria-hidden />
            </span>
            <p className="font-black text-success">{t("adminProducts.csvDone")}</p>
            <p className="text-xs text-success">
              {valid} {t("adminProducts.csvValid")} · {skipped} {t("adminProducts.csvSkipped")}
            </p>
          </div>
        )}

        <DialogFooter className="gap-2">
          {step > 1 && step < 4 && (
            <Button variant="outline" onClick={() => setStep((step - 1) as 1 | 2 | 3)}>
              {t("common.back")}
            </Button>
          )}
          {step < 4 ? (
            <Button
              disabled={step === 1}
              onClick={() => {
                if (step === 3) {
                  toast.success(t("adminProducts.csvDone"));
                  setStep(4);
                  return;
                }
                setStep((step + 1) as 1 | 2 | 3 | 4);
              }}
            >
              {step === 3 ? t("adminProducts.csvConfirm") : t("common.next")}
            </Button>
          ) : (
            <Button onClick={() => onOpenChange(false)}>{t("common.close")}</Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function BulkBar({
  selected,
  clear,
  snapshot,
  restore,
  onDone,
}: {
  selected: string[];
  clear: () => void;
  snapshot: () => void;
  restore: () => void;
  onDone: () => void;
}) {
  const app = useApp();
  const { t } = app;
  return (
    <div className="fixed inset-x-0 bottom-12 z-40 px-3">
      <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-2 rounded-2xl border bg-ink p-2 text-ink-foreground shadow-lift">
        <span className="rounded-full bg-current/10 px-2.5 py-1 text-xs font-black">
          <span className="ltr-iso">{selected.length}</span> {t("adminProducts.bulkBar")}
        </span>
        <Select
          onValueChange={(value) => {
            snapshot();
            selected.forEach((id) => app.setAvailability(id, value as Availability));
            toast.success(t("adminProducts.bulkDone"), {
              action: { label: t("common.undo"), onClick: restore },
            });
            onDone();
          }}
        >
          <SelectTrigger
            className="h-9 w-36 border-current/25 bg-current/10 text-xs text-ink-foreground"
            aria-label={t("adminProducts.bulkAvailability")}
          >
            <SelectValue placeholder={t("adminProducts.bulkAvailability")} />
          </SelectTrigger>
          <SelectContent>
            {(["available", "limited", "soldout"] as Availability[]).map((value) => (
              <SelectItem key={value} value={value}>
                {t(`status.${value}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          onValueChange={(value) => {
            const slug = value === NO_CATEGORY ? "" : value;
            snapshot();
            selected.forEach((id) => app.setProductCategory(id, slug));
            toast.success(t("adminProducts.bulkDone"), {
              action: { label: t("common.undo"), onClick: restore },
            });
            onDone();
          }}
        >
          <SelectTrigger
            className="h-9 w-36 border-current/25 bg-current/10 text-xs text-ink-foreground"
            aria-label={t("adminProducts.bulkCategory")}
          >
            <SelectValue placeholder={t("adminProducts.bulkCategory")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NO_CATEGORY}>{t("adminProducts.noCategory")}</SelectItem>
            {app.categories.map((category) => (
              <SelectItem key={category.slug} value={category.slug}>
                {category.name[app.lang]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {[
          {
            key: "activate",
            label: t("adminProducts.bulkActivate"),
            run: () => selected.forEach((id) => app.setProductStatus(id, "active")),
          },
          {
            key: "deactivate",
            label: t("adminProducts.bulkDeactivate"),
            run: () => selected.forEach((id) => app.setProductStatus(id, "draft")),
          },
          {
            key: "feature",
            label: t("adminProducts.bulkFeature"),
            run: () =>
              selected.forEach((id) => {
                if (!app.productById(id)?.featured) app.toggleFeatured(id);
              }),
          },
        ].map((action) => (
          <button
            key={action.key}
            type="button"
            onClick={() => {
              snapshot();
              action.run();
              toast.success(t("adminProducts.bulkDone"), {
                action: { label: t("common.undo"), onClick: restore },
              });
              onDone();
            }}
            className="min-h-9 rounded-lg bg-current/10 px-2.5 text-[11px] font-bold hover:bg-current/20"
          >
            {action.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            const ids = [...selected];
            onDone();
            void Promise.all(ids.map((id) => app.deleteProduct(id)))
              .then(() => toast.success(t("adminProducts.bulkDone")))
              .catch((error: unknown) =>
                toast.error(error instanceof Error ? error.message : t("common.error")),
              );
          }}
          className="min-h-9 rounded-lg bg-danger px-2.5 text-[11px] font-bold text-on-danger hover:opacity-90"
        >
          {t("adminProducts.bulkDelete")}
        </button>
        <button
          type="button"
          onClick={clear}
          className="ms-auto min-h-9 px-2 text-xs font-bold underline-offset-2 hover:underline"
        >
          {t("common.cancel")}
        </button>
      </div>
    </div>
  );
}

function PdfDialog({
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
    image: t("adminProducts.colImage"),
    name: t("adminProducts.colName"),
    barcode: t("adminProducts.colBarcode"),
    category: t("adminProducts.colCategory"),
    price: t("adminProducts.colPrice"),
    availability: t("adminProducts.colAvailability"),
    status: t("adminProducts.colStatus"),
    featured: t("adminProducts.colFeatured"),
    updated: t("adminProducts.colUpdated"),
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
          text: product.name[app.lang] || product.name.ar,
        };
      case "barcode":
        return { kind: "text", text: product.barcode ?? "—", mono: true };
      case "category":
        return { kind: "text", text: app.categoryName(product.category) || "—" };
      case "price":
        return { kind: "strong", text: app.money(finalUsd(product)) };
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
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            onClick={() => setCsvOpen(true)}
            className="h-11 rounded-xl bg-surface shadow-none"
          >
            <FileUp className="size-4" aria-hidden />
            {t("adminProducts.import")}
          </Button>
          <Button
            variant="outline"
            onClick={() => setPdfOpen(true)}
            className="h-11 rounded-xl bg-surface shadow-none"
          >
            <FileDown className="size-4" aria-hidden />
            {t("adminProducts.exportPdf")}
          </Button>
          <Button
            onClick={() => {
              setPanelProduct(null);
              setPanelDuplicate(false);
              setPanelOpen(true);
            }}
            aria-expanded={panelOpen}
            className="h-11 rounded-xl font-extrabold"
          >
            <Plus className="size-4" aria-hidden />
            {t("adminProducts.add")}
          </Button>
        </div>
      }
      toolbar={
        <>
          <div className="w-full min-w-0 lg:w-auto lg:flex-1">
            <AdminSearch value={q} onChange={setQ} placeholder={t("adminProducts.search")} />
          </div>

          {/* Two filters per row on mobile and tablet; one toolbar row from lg. */}
          <div className="grid w-full grid-cols-2 gap-2 lg:contents">
            <Select
              value={statusFilter === "all" ? "" : statusFilter}
              onValueChange={(value) => setStatusFilter(value as ProductStatus | "all")}
            >
              <SelectTrigger
                className="h-11 w-full min-w-0 rounded-xl border bg-surface lg:w-32 xl:w-36"
                aria-label={t("common.status")}
              >
                <SelectValue placeholder={t("common.status")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("adminProducts.statusAll")}</SelectItem>
                <SelectItem value="active">{t("status.active")}</SelectItem>
                <SelectItem value="unpublished">{t("status.unpublished")}</SelectItem>
                <SelectItem value="draft">{t("status.draft")}</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={categoryFilter === "all" ? "" : categoryFilter}
              onValueChange={setCategoryFilter}
            >
              <SelectTrigger
                className="h-11 w-full min-w-0 rounded-xl border bg-surface lg:w-32 xl:w-36"
                aria-label={t("filters.category")}
              >
                <SelectValue placeholder={t("filters.category")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("adminProducts.categoryAll")}</SelectItem>
                {app.categories.map((category) => (
                  <SelectItem key={category.slug} value={category.slug}>
                    {category.name[app.lang]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={availability === "all" ? "" : availability}
              onValueChange={(value) => setAvailability(value as Availability | "all")}
            >
              <SelectTrigger
                className="h-11 w-full min-w-0 rounded-xl border bg-surface lg:w-32 xl:w-36"
                aria-label={t("adminProducts.colAvailability")}
              >
                <SelectValue placeholder={t("adminProducts.colAvailability")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("adminProducts.availabilityAll")}</SelectItem>
                {(["available", "limited", "soldout"] as Availability[]).map((value) => (
                  <SelectItem key={value} value={value}>
                    {t(`status.${value}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={tierFilter === "all" ? "" : tierFilter}
              onValueChange={(value) => setTierFilter(value as TierFilter)}
            >
              <SelectTrigger
                className="h-11 w-full min-w-0 rounded-xl border bg-surface lg:w-36 xl:w-44"
                aria-label={t("adminProducts.priceTier")}
              >
                <SelectValue placeholder={t("adminProducts.priceTier")} />
              </SelectTrigger>
              <SelectContent>
                {TIER_FILTERS.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {t(item.key)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Popover open={colsOpen} onOpenChange={setColsOpen}>
              <PopoverTrigger className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border bg-surface px-3 text-sm font-bold hover:bg-muted lg:w-auto">
                {t("adminProducts.columns")}
                <ChevronDown className="size-4" aria-hidden />
              </PopoverTrigger>
              <PopoverContent align="end" className="w-52">
                <div className="grid gap-1">
                  {TABLE_COLS.map((key) => (
                    <label key={key} className="flex min-h-9 items-center gap-2 text-xs font-bold">
                      <Checkbox
                        checked={cols[key]}
                        onCheckedChange={(checked) =>
                          setCols((prev) => ({ ...prev, [key]: checked === true }))
                        }
                      />
                      {key === "image"
                        ? t("adminProducts.colImage")
                        : key === "name"
                          ? t("adminProducts.colName")
                          : key === "category"
                            ? t("common.category")
                            : key === "barcode"
                              ? t("adminProducts.colBarcode")
                              : key === "price"
                                ? t("adminProducts.colPrice")
                                : key === "availability"
                                  ? t("adminProducts.colAvailability")
                                  : key === "status"
                                    ? t("adminProducts.colStatus")
                                    : key === "featured"
                                      ? t("adminProducts.colFeatured")
                                      : t("adminProducts.colUpdated")}
                    </label>
                  ))}
                  <button
                    type="button"
                    onClick={() => setDense((value) => !value)}
                    aria-pressed={dense}
                    className="mt-1 min-h-9 rounded-lg border px-2 text-[11px] font-bold hover:bg-muted"
                  >
                    {t("adminProducts.density")}: {dense ? "S" : "M"}
                  </button>
                </div>
              </PopoverContent>
            </Popover>

            <div
              className="inline-flex w-full items-center justify-center rounded-xl border bg-surface p-0.5 lg:w-auto"
              role="group"
              aria-label={t("adminProducts.viewTable")}
            >
              <button
                type="button"
                onClick={() => setView("table")}
                aria-pressed={view === "table"}
                aria-label={t("adminProducts.viewTable")}
                className={cn(
                  "grid size-9 place-items-center rounded-lg",
                  view === "table" ? "bg-primary text-primary-foreground" : "text-muted-foreground",
                )}
              >
                <List className="size-4" aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => setView("grid")}
                aria-pressed={view === "grid"}
                aria-label={t("adminProducts.viewGrid")}
                className={cn(
                  "grid size-9 place-items-center rounded-lg",
                  view === "grid" ? "bg-primary text-primary-foreground" : "text-muted-foreground",
                )}
              >
                <LayoutGrid className="size-4" aria-hidden />
              </button>
            </div>
          </div>
        </>
      }
    >
      <div dir="ltr" className="flex min-h-0 flex-1 flex-col gap-2 md:flex-row md:items-stretch">
        {panelOpen && (
          <ProductPanel
            // A new key starts a clean panel for each product, a new product, or a copy.
            key={`${panelProduct?.id ?? "new"}:${panelDuplicate ? "copy" : "edit"}`}
            product={panelProduct}
            duplicate={panelDuplicate}
            onClose={() => {
              setPanelOpen(false);
              setPanelProduct(null);
              setPanelDuplicate(false);
            }}
            onSaved={() => {
              setPanelOpen(false);
              setPanelProduct(null);
              setPanelDuplicate(false);
            }}
          />
        )}
        <div
          dir={app.isRtl ? "rtl" : "ltr"}
          className="order-2 flex min-h-0 min-w-0 flex-1 flex-col"
        >
          {list.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                icon={<Package className="size-6" />}
                title={q ? t("adminProducts.filteredEmpty") : t("adminProducts.emptyTitle")}
                body={t("adminProducts.emptyBody")}
                action={
                  <Button
                    onClick={() => {
                      setPanelProduct(null);
                      setPanelDuplicate(false);
                      setPanelOpen(true);
                    }}
                  >
                    {t("adminProducts.add")}
                  </Button>
                }
              />
            </div>
          ) : view === "grid" ? (
            <div className="mt-3 grid min-h-0 flex-1 content-start grid-cols-1 gap-3 overflow-y-auto sm:grid-cols-2 xl:grid-cols-3">
              {list.map((product) => (
                <article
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
                  className="flex cursor-pointer gap-3 rounded-2xl border bg-card p-2.5"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setPanelProduct(product);
                      setPanelDuplicate(false);
                      setPanelOpen(true);
                    }}
                    className="size-20 shrink-0 overflow-hidden rounded-xl"
                  >
                    <ProductArt product={product} className="size-full" iconClass="size-6" />
                  </button>
                  <div className="grid min-w-0 flex-1 content-start gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setPanelProduct(product);
                        setPanelDuplicate(false);
                        setPanelOpen(true);
                      }}
                      className="line-clamp-2 text-start text-sm font-bold hover:underline"
                    >
                      {product.name[app.lang]}
                    </button>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <ProductStatusBadge status={product.status} />
                      <span className="text-[10px] text-muted-foreground">
                        {app.categoryName(product.category)}
                      </span>
                    </div>
                    <PriceBlock product={product} />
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
                        <Pencil className="size-4" aria-hidden />
                        {t("common.edit")}
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onSelect={() => {
                          setPanelProduct(product);
                          setPanelDuplicate(true);
                          setPanelOpen(true);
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
                </article>
              ))}
            </div>
          ) : (
            <>
              <div className="mt-3 hidden min-h-0 flex-1 overflow-auto rounded-2xl border bg-card md:block">
                <table className="admin-table sticky-head w-full min-w-[1180px] text-sm">
                  <thead className="bg-surface-muted text-xs text-muted-foreground">
                    <tr>
                      <th className="w-10 px-2 py-2">
                        <Checkbox
                          aria-label={t("common.all")}
                          checked={allSelected}
                          onCheckedChange={(checked) =>
                            setSelected(checked === true ? list.map((product) => product.id) : [])
                          }
                        />
                      </th>
                      {cols.image && (
                        <th className="w-16 px-2 py-2 text-start font-bold">
                          {t("adminProducts.colImage")}
                        </th>
                      )}
                      {cols.name && (
                        <th className="px-2 py-2 text-center font-bold">
                          {t("adminProducts.colName")}
                        </th>
                      )}
                      {cols.barcode && (
                        <th className="px-2 py-2 text-start font-bold">
                          {t("adminProducts.colBarcode")}
                        </th>
                      )}
                      {cols.category && (
                        <th className="px-2 py-2 text-start font-bold">{t("common.category")}</th>
                      )}
                      {cols.price && (
                        <th className="px-2 py-2 text-start font-bold">
                          {t("adminProducts.colPrice")}
                        </th>
                      )}
                      {cols.availability && (
                        <th className="px-2 py-2 text-start font-bold">
                          {t("adminProducts.colAvailability")}
                        </th>
                      )}
                      {cols.status && (
                        <th className="px-2 py-2 text-start font-bold">
                          {t("adminProducts.colStatus")}
                        </th>
                      )}
                      {cols.featured && (
                        <th className="px-2 py-2 text-center font-bold">
                          {t("adminProducts.colFeatured")}
                        </th>
                      )}
                      {cols.updated && (
                        <th className="px-2 py-2 text-start font-bold">
                          {t("adminProducts.colUpdated")}
                        </th>
                      )}
                      <th className="w-10 px-2 py-2">
                        <span className="sr-only">{t("common.actions")}</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {list.map((product) => (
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
                    ))}
                  </tbody>
                </table>
              </div>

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
            </>
          )}

          {selected.length > 0 && (
            <BulkBar
              selected={selected}
              clear={() => setSelected([])}
              snapshot={snapshot}
              restore={restore}
              onDone={() => setSelected([])}
            />
          )}

          <CsvDialog open={csvOpen} onOpenChange={setCsvOpen} />

          <PdfDialog open={pdfOpen} onOpenChange={setPdfOpen} products={list} />

          <ConfirmDialog
            open={Boolean(deleting)}
            onOpenChange={(open) => !open && setDeleting(null)}
            title={t("adminProducts.deleteTitle")}
            body={t("adminProducts.deleteBody")}
            confirmLabel={t("common.delete")}
            destructive
            onConfirm={() => {
              if (!deleting) return;
              const id = deleting.id;
              app
                .deleteProduct(id)
                .then(() => toast.success(t("common.done")))
                .catch((error: unknown) =>
                  toast.error(error instanceof Error ? error.message : t("common.error")),
                );
            }}
          />
        </div>
      </div>
    </AdminPage>
  );
}
