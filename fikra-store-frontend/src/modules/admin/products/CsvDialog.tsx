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
  type ColKey,
  type TierFilter,
  type ExportCol,
} from "@/modules/admin/products/products-shared";
export function CsvDialog({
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
              <span className="text-xs text-muted-foreground">.xlsx</span>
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
                    "Excel: name",
                    "Excel: price",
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
