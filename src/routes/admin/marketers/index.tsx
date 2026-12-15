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
} from "@/lib/api";
import { useAdminPref } from "@/lib/admin-prefs";
import { useApp } from "@/lib/app-state";
import { cn } from "@/lib/utils";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminSearch } from "@/components/admin/AdminToolbar";
import { ConfirmDialog, EmptyState, Field } from "@/components/kit";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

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
    <AdminShell title={t("adminMarketers.title")} description={t("adminMarketers.description")}>
      <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
        <AdminSearch value={q} onChange={setQ} placeholder={t("adminMarketers.search")} />
        <Select
          value={status === "all" ? "" : status}
          onValueChange={(value) => setStatus((value || "all") as MarketerStatus | "all")}
        >
          <SelectTrigger
            className="h-11 w-full min-w-0 rounded-xl border bg-surface sm:w-48"
            aria-label={t("adminMarketers.colStatus")}
          >
            <SelectValue placeholder={t("adminMarketers.statusAll")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("adminMarketers.statusAll")}</SelectItem>
            {STATUS_VALUES.map((value) => (
              <SelectItem key={value} value={value}>
                {t(statusKey(value))}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <section className="mt-3 rounded-2xl border bg-card p-3">
        <h2 className="text-sm font-black">{t("adminMarketers.defaultsTitle")}</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">{t("adminMarketers.defaultsBody")}</p>
        <div className="mt-2 grid gap-2 sm:grid-cols-[160px_160px_auto] sm:items-end">
          <Field label={t("adminMarketers.discountPct")} htmlFor="marketer-default-discount">
            <Input
              id="marketer-default-discount"
              type="number"
              min={0}
              max={100}
              step="0.5"
              value={draftDiscount}
              onChange={(event) => setDraftDiscount(event.target.value)}
              className="ltr-iso h-10"
            />
          </Field>
          <Field label={t("adminMarketers.commissionPct")} htmlFor="marketer-default-commission">
            <Input
              id="marketer-default-commission"
              type="number"
              min={0}
              max={100}
              step="0.5"
              value={draftCommission}
              onChange={(event) => setDraftCommission(event.target.value)}
              className="ltr-iso h-10"
            />
          </Field>
          <Button
            type="button"
            variant="outline"
            disabled={savingDefaults}
            onClick={saveDefaults}
            className="h-10 rounded-xl font-bold"
          >
            {savingDefaults ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
            {t("adminMarketers.saveDefaults")}
          </Button>
        </div>
      </section>

      {loading ? (
        <div className="mt-8 flex justify-center">
          <Loader2 className="size-6 animate-spin text-muted-foreground" aria-hidden />
        </div>
      ) : rows.length === 0 ? (
        <div className="mt-3">
          <EmptyState
            icon={<Handshake className="size-6" />}
            title={t("adminMarketers.empty")}
            body={t("adminMarketers.emptyBody")}
          />
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-3">
          <EmptyState title={t("adminMarketers.filteredEmpty")} body={t("adminMarketers.search")} />
        </div>
      ) : (
        <>
          <div className="mt-3 hidden overflow-auto rounded-2xl border bg-card md:block">
            <table className="admin-table w-full min-w-[860px] text-sm">
              <thead className="bg-surface-muted text-xs text-muted-foreground">
                <tr>
                  {[
                    t("adminMarketers.colName"),
                    t("adminMarketers.colCode"),
                    t("adminMarketers.colStatus"),
                    t("adminMarketers.colDiscount"),
                    t("adminMarketers.colCommission"),
                    t("adminMarketers.colOrders"),
                    t("adminMarketers.colSales"),
                    t("adminMarketers.colEarnings"),
                    t("common.actions"),
                  ].map((label) => (
                    <th key={label} className="px-3 py-2.5 text-start font-bold">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => (
                  <tr key={row.id} className="border-t align-top hover:bg-surface-muted/60">
                    <td className="px-3 py-2.5">
                      <span className="block font-bold">{row.fullName}</span>
                      <span className="ltr-iso block text-xs text-muted-foreground">
                        {row.phone}
                      </span>
                    </td>
                    <td className="ltr-iso px-3 py-2.5 font-bold">{row.code || "—"}</td>
                    <td className="px-3 py-2.5">
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[11px] font-bold",
                          statusTone(row.status),
                        )}
                      >
                        {t(statusKey(row.status))}
                      </span>
                    </td>
                    <td className="ltr-iso px-3 py-2.5">{row.customerDiscountPct}%</td>
                    <td className="ltr-iso px-3 py-2.5">{row.commissionPct}%</td>
                    <td className="ltr-iso px-3 py-2.5">{row.ordersCount}</td>
                    <td className="ltr-iso px-3 py-2.5">{app.money(row.ordersTotalUsd)}</td>
                    <td className="px-3 py-2.5 text-xs">
                      <span className="block">
                        {t("marketer.statsPending")}:{" "}
                        <span className="ltr-iso font-bold">{app.money(row.pendingUsd)}</span>
                      </span>
                      <span className="block">
                        {t("marketer.statsEarned")}:{" "}
                        <span className="ltr-iso font-bold">{app.money(row.earnedUsd)}</span>
                      </span>
                      <span className="block">
                        {t("marketer.statsPaid")}:{" "}
                        <span className="ltr-iso font-bold">{app.money(row.paidUsd)}</span>
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex flex-wrap gap-1.5">
                        {row.status === "pending" && (
                          <>
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => openApprove(row)}
                              className="h-8 rounded-lg px-2.5 text-xs font-bold"
                            >
                              {t("adminMarketers.approve")}
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => setConfirm({ type: "reject", row })}
                              className="h-8 rounded-lg px-2.5 text-xs font-bold text-danger"
                            >
                              {t("adminMarketers.reject")}
                            </Button>
                          </>
                        )}
                        {row.status === "active" && (
                          <>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => openEdit(row)}
                              className="h-8 rounded-lg px-2.5 text-xs font-bold"
                            >
                              {t("common.edit")}
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => setConfirm({ type: "suspend", row })}
                              className="h-8 rounded-lg px-2.5 text-xs font-bold text-danger"
                            >
                              {t("adminMarketers.suspend")}
                            </Button>
                          </>
                        )}
                        {row.status === "suspended" && (
                          <>
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => reactivate(row)}
                              className="h-8 rounded-lg px-2.5 text-xs font-bold"
                            >
                              {t("adminMarketers.reactivate")}
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => openEdit(row)}
                              className="h-8 rounded-lg px-2.5 text-xs font-bold"
                            >
                              {t("common.edit")}
                            </Button>
                          </>
                        )}
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => openDetail(row)}
                          className="h-8 rounded-lg px-2.5 text-xs font-bold"
                        >
                          {t("adminMarketers.details")}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="mt-3 grid gap-2 md:hidden">
            {filtered.map((row) => (
              <li key={row.id} className="rounded-2xl border bg-card p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold">{row.fullName}</span>
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[11px] font-bold",
                      statusTone(row.status),
                    )}
                  >
                    {t(statusKey(row.status))}
                  </span>
                  <span className="ltr-iso ms-auto font-black">{row.code || "—"}</span>
                </div>
                <p className="ltr-iso mt-0.5 text-xs text-muted-foreground">{row.phone}</p>
                <div className="mt-2 flex flex-wrap gap-2 text-xs">
                  <span className="rounded-lg bg-surface-muted px-2 py-1">
                    {t("adminMarketers.colDiscount")}:{" "}
                    <b className="ltr-iso">{row.customerDiscountPct}%</b>
                  </span>
                  <span className="rounded-lg bg-surface-muted px-2 py-1">
                    {t("adminMarketers.colCommission")}:{" "}
                    <b className="ltr-iso">{row.commissionPct}%</b>
                  </span>
                  <span className="rounded-lg bg-surface-muted px-2 py-1">
                    {t("adminMarketers.colOrders")}: <b className="ltr-iso">{row.ordersCount}</b>
                  </span>
                  <span className="rounded-lg bg-surface-muted px-2 py-1">
                    {t("adminMarketers.colSales")}:{" "}
                    <b className="ltr-iso">{app.money(row.ordersTotalUsd)}</b>
                  </span>
                </div>
                <div className="mt-1.5 flex flex-wrap gap-2 text-xs">
                  <span className="rounded-lg bg-surface-muted px-2 py-1">
                    {t("adminMarketers.commissionPending")}:{" "}
                    <b className="ltr-iso">{app.money(row.pendingUsd)}</b>
                  </span>
                  <span className="rounded-lg bg-surface-muted px-2 py-1">
                    {t("adminMarketers.commissionEarned")}:{" "}
                    <b className="ltr-iso">{app.money(row.earnedUsd)}</b>
                  </span>
                  <span className="rounded-lg bg-surface-muted px-2 py-1">
                    {t("adminMarketers.commissionPaid")}:{" "}
                    <b className="ltr-iso">{app.money(row.paidUsd)}</b>
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {row.status === "pending" && (
                    <>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => openApprove(row)}
                        className="h-9 rounded-lg px-3 text-xs font-bold"
                      >
                        {t("adminMarketers.approve")}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setConfirm({ type: "reject", row })}
                        className="h-9 rounded-lg px-3 text-xs font-bold text-danger"
                      >
                        {t("adminMarketers.reject")}
                      </Button>
                    </>
                  )}
                  {row.status === "active" && (
                    <>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => openEdit(row)}
                        className="h-9 rounded-lg px-3 text-xs font-bold"
                      >
                        {t("common.edit")}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setConfirm({ type: "suspend", row })}
                        className="h-9 rounded-lg px-3 text-xs font-bold text-danger"
                      >
                        {t("adminMarketers.suspend")}
                      </Button>
                    </>
                  )}
                  {row.status === "suspended" && (
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => reactivate(row)}
                      className="h-9 rounded-lg px-3 text-xs font-bold"
                    >
                      {t("adminMarketers.reactivate")}
                    </Button>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => openDetail(row)}
                    className="h-9 rounded-lg px-3 text-xs font-bold"
                  >
                    {t("adminMarketers.details")}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      <Dialog open={Boolean(edit)} onOpenChange={(open) => !open && setEdit(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {edit?.mode === "approve"
                ? t("adminMarketers.approveTitle")
                : t("adminMarketers.editTitle")}
            </DialogTitle>
          </DialogHeader>
          <form
            className="grid gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              saveEdit();
            }}
          >
            <p className="text-xs text-muted-foreground">
              {edit?.row.fullName} — <span className="ltr-iso">{edit?.row.phone}</span>
            </p>
            <Field
              label={t("adminMarketers.code")}
              htmlFor="marketer-code"
              required
              hint={t("adminMarketers.codeHint")}
            >
              <Input
                id="marketer-code"
                value={code}
                onChange={(event) => setCode(event.target.value.toUpperCase())}
                className="ltr-iso h-11 uppercase"
              />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={t("adminMarketers.discountPct")} htmlFor="marketer-discount" required>
                <Input
                  id="marketer-discount"
                  type="number"
                  min={1}
                  max={100}
                  step="0.5"
                  value={discountPct}
                  onChange={(event) => setDiscountPct(event.target.value)}
                  className="ltr-iso h-11"
                />
              </Field>
              <Field
                label={t("adminMarketers.commissionPct")}
                htmlFor="marketer-commission"
                required
              >
                <Input
                  id="marketer-commission"
                  type="number"
                  min={0}
                  max={100}
                  step="0.5"
                  value={commissionPct}
                  onChange={(event) => setCommissionPct(event.target.value)}
                  className="ltr-iso h-11"
                />
              </Field>
            </div>
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setEdit(null)}>
                {t("common.cancel")}
              </Button>
              <Button type="submit" disabled={busy}>
                {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
                {t("common.save")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(detailFor)}
        onOpenChange={(open) => {
          if (!open) {
            setDetailFor(null);
            setDetailOrders([]);
          }
        }}
      >
        <DialogContent className="max-h-[88vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {t("adminMarketers.details")}
              {detailFor ? ` — ${detailFor.fullName}` : ""}
            </DialogTitle>
          </DialogHeader>
          {detailFor && (
            <div className="grid gap-3">
              <section className="rounded-2xl bg-surface-muted p-3 text-xs">
                <h3 className="font-black">{t("adminMarketers.profile")}</h3>
                <dl className="mt-2 grid gap-1.5 sm:grid-cols-2">
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-muted-foreground">{t("marketer.phone")}</dt>
                    <dd className="ltr-iso font-bold">{detailFor.phone}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-muted-foreground">{t("adminMarketers.colCode")}</dt>
                    <dd className="ltr-iso font-bold">{detailFor.code || "—"}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-muted-foreground">{t("adminMarketers.colStatus")}</dt>
                    <dd>
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[11px] font-bold",
                          statusTone(detailFor.status),
                        )}
                      >
                        {t(statusKey(detailFor.status))}
                      </span>
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-muted-foreground">{t("adminMarketers.joined")}</dt>
                    <dd>{app.date(detailFor.createdAt)}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-muted-foreground">{t("adminMarketers.colDiscount")}</dt>
                    <dd className="ltr-iso font-bold">{detailFor.customerDiscountPct}%</dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-muted-foreground">{t("adminMarketers.colCommission")}</dt>
                    <dd className="ltr-iso font-bold">{detailFor.commissionPct}%</dd>
                  </div>
                </dl>
                <div className="mt-2 border-t pt-2">
                  <p className="font-bold">{t("adminMarketers.contact")}</p>
                  {detailFor.instagram || detailFor.whatsapp ? (
                    <p className="mt-1 flex flex-wrap gap-2 text-muted-foreground">
                      {detailFor.instagram && (
                        <span className="ltr-iso">Instagram: {detailFor.instagram}</span>
                      )}
                      {detailFor.whatsapp && (
                        <span className="ltr-iso">WhatsApp: {detailFor.whatsapp}</span>
                      )}
                    </p>
                  ) : (
                    <p className="mt-1 text-muted-foreground">{t("adminMarketers.noContact")}</p>
                  )}
                  {detailFor.note && (
                    <p className="mt-2">
                      <span className="font-bold">{t("adminMarketers.bio")}:</span> {detailFor.note}
                    </p>
                  )}
                </div>
              </section>

              <section>
                <h3 className="text-sm font-black">{t("adminMarketers.statsTitle")}</h3>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {[
                    { label: t("marketer.statsOrders"), value: String(detailFor.ordersCount) },
                    { label: t("marketer.statsSales"), value: app.money(detailFor.ordersTotalUsd) },
                    { label: t("marketer.statsPending"), value: app.money(detailFor.pendingUsd) },
                    { label: t("marketer.statsEarned"), value: app.money(detailFor.earnedUsd) },
                    { label: t("marketer.statsPaid"), value: app.money(detailFor.paidUsd) },
                  ].map((item) => (
                    <div key={item.label} className="rounded-xl border bg-card p-2.5">
                      <p className="text-[11px] font-bold text-muted-foreground">{item.label}</p>
                      <p className="ltr-iso mt-1 text-sm font-black">{item.value}</p>
                    </div>
                  ))}
                </div>
              </section>

              <section>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-black">{t("adminMarketers.ordersTitle")}</h3>
                  {earnedOrders.length > 0 && (
                    <Button
                      type="button"
                      size="sm"
                      disabled={busy}
                      onClick={() => payCommission(detailFor, earnedOrders)}
                      className="h-8 rounded-lg px-2.5 text-xs font-bold"
                    >
                      {t("adminMarketers.payAll")}
                    </Button>
                  )}
                </div>
                {detailLoading ? (
                  <div className="mt-3 flex justify-center">
                    <Loader2 className="size-5 animate-spin text-muted-foreground" aria-hidden />
                  </div>
                ) : marketerOrders.length === 0 ? (
                  <p className="mt-2 rounded-xl bg-surface-muted p-3 text-xs text-muted-foreground">
                    {t("adminMarketers.noOrders")}
                  </p>
                ) : (
                  <ul className="mt-2 grid max-h-80 gap-2 overflow-y-auto">
                    {marketerOrders.map((order) => (
                      <li
                        key={order.no}
                        className="flex flex-wrap items-center gap-2 rounded-xl border p-2.5 text-xs"
                      >
                        <span className="ltr-iso font-black">{order.no}</span>
                        <span className="font-bold">{order.customerName}</span>
                        <span className="text-muted-foreground">{app.date(order.createdAt)}</span>
                        <span className="ltr-iso font-bold">{app.money(order.totalUsd)}</span>
                        <span className="ltr-iso rounded-full bg-success-soft px-2 py-0.5 font-bold text-success">
                          {app.money(order.commissionUsd)}
                        </span>
                        <span className="rounded-full bg-muted px-2 py-0.5 font-bold">
                          {t(`status.${order.status}`)}
                        </span>
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 font-bold",
                            order.commissionStatus === "paid"
                              ? "bg-success-soft text-success"
                              : order.commissionStatus === "void"
                                ? "bg-muted text-muted-foreground"
                                : "bg-accent text-accent-foreground",
                          )}
                        >
                          {t(commissionKey(order.commissionStatus))}
                        </span>
                        {order.commissionStatus === "earned" && (
                          <Button
                            type="button"
                            size="sm"
                            disabled={busy}
                            onClick={() => payCommission(detailFor, [order.no])}
                            className="ms-auto h-8 rounded-lg px-2.5 text-xs font-bold"
                          >
                            {t("adminMarketers.markPaid")}
                          </Button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDetailFor(null)}>
              {t("common.close")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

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
    </AdminShell>
  );
}
