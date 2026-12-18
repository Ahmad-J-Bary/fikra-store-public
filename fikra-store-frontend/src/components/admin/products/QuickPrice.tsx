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
import { NO_CATEGORY, DEFAULT_COLS, TABLE_COLS, TIER_FILTERS, EXPORT_COLS, DEFAULT_EXPORT_COLS, type ColKey, type TierFilter, type ExportCol } from "@/components/admin/products/products-shared";
export function QuickPrice({ product, onClose }: { product: Product; onClose: () => void }) {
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

