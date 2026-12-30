import { useCallback, useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { api, type MarketerAdminRow, type MarketerStatus } from "@/shared/lib/api";
import { useAdminPref } from "@/shared/lib/admin-prefs";
import { useApp } from "@/shared/lib/app-state";
import { useAppLocation, useAppNavigate } from "@/shared/navigation";
import { AdminPage } from "@/modules/admin/AdminPage";
import { ConfirmDialog } from "@/shared/kit";
import { MarketerToolbar } from "@/modules/admin/marketers/marketer-toolbar";
import { MarketerTable } from "@/modules/admin/marketers/marketer-table";
import { MarketerPanel } from "@/modules/admin/marketers/marketer-panel";
import { RecordWorkspace } from "@/modules/admin/record-workspace";

const STATUS_VALUES: MarketerStatus[] = ["pending", "active", "suspended", "rejected"];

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

type ConfirmState = { type: "reject" | "suspend"; row: MarketerAdminRow };

/** Marketer join requests. Rendered inside the join-requests page tabs. */
export function MarketersScreen({ tabs }: { tabs?: ReactNode }) {
  const app = useApp();
  const { t } = app;
  const { search } = useAppLocation();
  const navigate = useAppNavigate();
  const selectedMarketer = new URLSearchParams(search).get("marketer") ?? undefined;

  const [rows, setRows] = useState<MarketerAdminRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [status, setStatus] = useAdminPref<MarketerStatus | "all">("marketers.status", "all");
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [editNonce, setEditNonce] = useState(0);
  const [refreshNonce, setRefreshNonce] = useState(0);

  const load = useCallback(async () => {
    try {
      setRows(await api.adminMarketers());
      setRefreshNonce((current) => current + 1);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("common.error"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void load();
  }, [load]);

  const openMarketer = (row: MarketerAdminRow) => {
    setEditNonce(0);
    navigate(`/admin/join-requests?tab=marketers&marketer=${encodeURIComponent(row.id)}`);
  };

  const editMarketer = (row: MarketerAdminRow) => {
    setEditNonce((current) => current + 1);
    navigate(`/admin/join-requests?tab=marketers&marketer=${encodeURIComponent(row.id)}`);
  };

  const closePanel = () => {
    setEditNonce(0);
    navigate("/admin/join-requests?tab=marketers");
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

  const selected = rows.find((row) => row.id === selectedMarketer) ?? null;
  const panelOpen = Boolean(selectedMarketer);
  const activeFilterCount = status !== "all" ? 1 : 0;
  const clearFilters = () => setStatus("all");

  return (
    <AdminPage
      title={t("admin.navJoinRequests")}
      headerTabs={tabs}
      navCollapsed={panelOpen}
      search={{ value: q, onChange: setQ, placeholder: t("adminMarketers.search") }}
      activeFilterCount={activeFilterCount}
      onClearFilters={clearFilters}
      toolbar={<MarketerToolbar {...{ STATUS_VALUES, setStatus, status, statusKey, t }} />}
    >
      <RecordWorkspace
        open={panelOpen}
        isRtl={app.isRtl}
        panel={
          selectedMarketer ? (
            <MarketerPanel
              key={selectedMarketer}
              marketerId={selectedMarketer}
              editNonce={editNonce}
              refreshNonce={refreshNonce}
              onClose={closePanel}
              onChanged={load}
              onReject={(row) => setConfirm({ type: "reject", row })}
              onSuspend={(row) => setConfirm({ type: "suspend", row })}
              onReactivate={reactivate}
            />
          ) : null
        }
      >
        <MarketerTable
          {...{
            app,
            filtered,
            loading,
            onOpen: openMarketer,
            onEdit: editMarketer,
            reactivate,
            rows,
            selectedId: selected?.id ?? selectedMarketer,
            setConfirm,
            statusKey,
            statusTone,
            t,
          }}
        />
      </RecordWorkspace>

      <ConfirmDialog
        open={Boolean(confirm)}
        onOpenChange={(open) => !open && setConfirm(null)}
        title={
          confirm?.type === "reject"
            ? t("adminMarketers.rejectConfirm", { name: confirm.row.fullName })
            : t("adminMarketers.suspendConfirm", { name: confirm?.row.fullName ?? "" })
        }
        body={confirm?.row.phone ?? ""}
        confirmLabel={
          confirm?.type === "reject" ? t("adminMarketers.reject") : t("adminMarketers.suspend")
        }
        destructive
        onConfirm={runConfirm}
      />
    </AdminPage>
  );
}
