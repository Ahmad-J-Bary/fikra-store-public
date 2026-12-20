import { createFileRoute } from "@tanstack/react-router";
import { Handshake, Loader2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  api,
  type MarketerAdminOrder,
  type MarketerAdminRow,
  type MarketerDefaults,
  type MarketerStatus,
} from "@/shared/lib/api";
import { useAdminPref } from "@/shared/lib/admin-prefs";
import { useApp } from "@/shared/lib/app-state";
import { cn } from "@/shared/lib/utils";
import { AdminPage } from "@/modules/admin/AdminPage";
import { ConfirmDialog, EmptyState, Field } from "@/shared/kit";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Input } from "@/shared/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { MarketerDefaultsCard, MarketerToolbar } from "@/modules/admin/marketers/marketer-toolbar";
import { MarketerTable } from "@/modules/admin/marketers/marketer-table";
import { MarketerEditDialog } from "@/modules/admin/marketers/marketer-edit-dialog";
import { MarketerDetail } from "@/modules/admin/marketers/marketer-detail";

export const Route = createFileRoute("/admin/marketers/")({
  head: () => ({ meta: [{ title: "المسوقون | إدارة المتجر" }] }),
  component: MarketersPage,
});

const STATUS_VALUES: MarketerStatus[] = ["pending", "active", "suspended", "rejected"];
const CODE_PATTERN = /^[A-Z0-9_-]{3,20}$/;

function statusKey(status: MarketerStatus): string {
  if (status === "active") return "adminMarketers.statusActive";
  if (status === "pending") return "adminMarketers.statusPending";
  if (status === "suspended") return "adminMarketers.statusSuspended";
  return "adminMarketers.statusRejected";
}

function statusTone(status: MarketerStatus): string {
  if (status === "active") return "bg-success-soft text-success";
  if (status === "pending") return "bg-accent text-accent-foreground";
  if (status === "suspended") return "bg-warning-soft text-warning";
  return "bg-danger-soft text-danger";
}

function commissionKey(status?: string): string {
  switch (status) {
    case "pending":
      return "status.commissionPending";
    case "earned":
      return "status.commissionEarned";
    case "paid":
      return "status.commissionPaid";
    case "void":
      return "status.commissionVoid";
    default:
      return "status.commissionNone";
  }
}

type EditState = { mode: "approve" | "edit"; row: MarketerAdminRow };
type ConfirmState = { type: "reject" | "suspend"; row: MarketerAdminRow };

function MarketersPage() {
  const app = useApp();
  const { t } = app;

  const [rows, setRows] = useState<MarketerAdminRow[]>([]);
  const [defaults, setDefaults] = useState<MarketerDefaults>({
    customerDiscountPct: 5,
    commissionPct: 5,
  });
  const [draftDiscount, setDraftDiscount] = useState("5");
  const [draftCommission, setDraftCommission] = useState("5");
  const [loading, setLoading] = useState(true);
  const [savingDefaults, setSavingDefaults] = useState(false);

  const [q, setQ] = useState("");
  const [status, setStatus] = useAdminPref<MarketerStatus | "all">("marketers.status", "all");

  const [edit, setEdit] = useState<EditState | null>(null);
  const [code, setCode] = useState("");
  const [discountPct, setDiscountPct] = useState("");
  const [commissionPct, setCommissionPct] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [detailFor, setDetailFor] = useState<MarketerAdminRow | null>(null);
  const [detailOrders, setDetailOrders] = useState<MarketerAdminOrder[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);

  const load = useCallback(async () => {
    try {
      const [list, settings] = await Promise.all([api.adminMarketers(), api.marketerDefaults()]);
      setRows(list);
      setDefaults(settings);
      setDraftDiscount(String(settings.customerDiscountPct));
      setDraftCommission(String(settings.commissionPct));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("common.error"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void load();
  }, [load]);

  const openApprove = (row: MarketerAdminRow) => {
    setEdit({ mode: "approve", row });
    setCode(row.code || `FIKRA${Math.floor(100 + Math.random() * 900)}`);
    setDiscountPct(String(row.customerDiscountPct || defaults.customerDiscountPct || 5));
    setCommissionPct(String(row.commissionPct || defaults.commissionPct || 5));
  };

  const openEdit = (row: MarketerAdminRow) => {
    setEdit({ mode: "edit", row });
    setCode(row.code);
    setDiscountPct(String(row.customerDiscountPct));
    setCommissionPct(String(row.commissionPct));
  };

  const saveEdit = () => {
    if (!edit || busy) return;
    const cleanCode = code.trim().toUpperCase();
    const discount = Number(discountPct);
    const commission = Number(commissionPct);
    if (!CODE_PATTERN.test(cleanCode)) {
      toast.error(t("adminMarketers.codeInvalid"));
      return;
    }
    if (
      !Number.isFinite(discount) ||
      discount <= 0 ||
      discount > 100 ||
      !Number.isFinite(commission) ||
      commission < 0 ||
      commission > 100
    ) {
      toast.error(t("adminMarketers.pctInvalid"));
      return;
    }
    setBusy(true);
    const input = { code: cleanCode, customerDiscountPct: discount, commissionPct: commission };
    const call =
      edit.mode === "approve"
        ? api.approveMarketer(edit.row.id, input)
        : api.updateMarketer(edit.row.id, input);
    void call
      .then(() => {
        toast.success(t("common.done"));
        setEdit(null);
        return load();
      })
      .catch((error: unknown) =>
        toast.error(error instanceof Error ? error.message : t("common.error")),
      )
      .finally(() => setBusy(false));
  };

  const saveDefaults = () => {
    const discount = Number(draftDiscount);
    const commission = Number(draftCommission);
    if (
      !Number.isFinite(discount) ||
      discount < 0 ||
      discount > 100 ||
      !Number.isFinite(commission) ||
      commission < 0 ||
      commission > 100
    ) {
      toast.error(t("adminMarketers.pctInvalid"));
      return;
    }
    setSavingDefaults(true);
    void api
      .saveMarketerDefaults({ customerDiscountPct: discount, commissionPct: commission })
      .then((saved) => {
        setDefaults(saved);
        toast.success(t("common.done"));
      })
      .catch((error: unknown) =>
        toast.error(error instanceof Error ? error.message : t("common.error")),
      )
      .finally(() => setSavingDefaults(false));
  };

  const runConfirm = () => {
    if (!confirm || busy) return;
    setBusy(true);
    const call =
      confirm.type === "reject"
        ? api.rejectMarketer(confirm.row.id)
        : api.setMarketerStatus(confirm.row.id, "suspended");
    void call
      .then(() => {
        toast.success(t("common.done"));
        setConfirm(null);
        return load();
      })
      .catch((error: unknown) =>
        toast.error(error instanceof Error ? error.message : t("common.error")),
      )
      .finally(() => setBusy(false));
  };

  const reactivate = (row: MarketerAdminRow) => {
    void api
      .setMarketerStatus(row.id, "active")
      .then(() => {
        toast.success(t("common.done"));
        return load();
      })
      .catch((error: unknown) =>
        toast.error(error instanceof Error ? error.message : t("common.error")),
      );
  };

  const loadDetail = useCallback(
    async (id: string) => {
      setDetailLoading(true);
      try {
        const data = await api.marketerDetail(id);
        setDetailOrders(data.orders);
        setDetailFor(data);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : t("common.error"));
      } finally {
        setDetailLoading(false);
      }
    },
    [t],
  );

  const openDetail = (row: MarketerAdminRow) => {
    setDetailFor(row);
    setDetailOrders([]);
    void loadDetail(row.id);
  };

  const payCommission = (row: MarketerAdminRow, orders: string[]) => {
    if (busy || orders.length === 0) return;
    setBusy(true);
    void api
      .payMarketerCommissions(row.id, orders)
      .then(() => {
        toast.success(t("adminMarketers.markPaidDone"));
        return Promise.all([load(), loadDetail(row.id), app.reloadAdminOrders().catch(() => {})]);
      })
      .catch((error: unknown) =>
        toast.error(error instanceof Error ? error.message : t("common.error")),
      )
      .finally(() => setBusy(false));
  };

  const filtered = rows
    .filter((row) => (status === "all" ? true : row.status === status))
    .filter((row) => {
      if (!q.trim()) return true;
      const needle = q.trim().toLowerCase();
      return (
        row.fullName.toLowerCase().includes(needle) ||
        row.phone.includes(needle) ||
        row.code.toLowerCase().includes(needle)
      );
    });

  const marketerOrders = detailOrders;
  const earnedOrders = detailOrders
    .filter((order) => order.commissionStatus === "earned")
    .map((order) => order.no);

  return (
    <AdminPage
      title={t("adminMarketers.title")}
      search={{ value: q, onChange: setQ, placeholder: t("adminMarketers.search") }}
      toolbar={<MarketerToolbar {...{ STATUS_VALUES, setStatus, status, statusKey, t }} />}
    >
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto">
        <MarketerDefaultsCard {...{ draftCommission, draftDiscount, saveDefaults, savingDefaults, setDraftCommission, setDraftDiscount, t }} />
        <MarketerTable {...{ app, filtered, loading, openApprove, openDetail, openEdit, reactivate, rows, setConfirm, statusKey, statusTone, t }} />
      </div>

      <MarketerEditDialog {...{ busy, code, commissionPct, discountPct, edit, saveEdit, setCode, setCommissionPct, setDiscountPct, setEdit, t }} />

      <MarketerDetail {...{ app, busy, commissionKey, confirm, detailFor, detailLoading, earnedOrders, marketerOrders, payCommission, runConfirm, setConfirm, setDetailFor, setDetailOrders, statusKey, statusTone, t }} />
    </AdminPage>
  );
}
