import { Handshake, Loader2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  api,
  type MarketerAdminDetail,
  type MarketerDefaults,
  type MarketerStatus,
} from "@/shared/lib/api";
import { useApp } from "@/shared/lib/app-state";
import { cn } from "@/shared/lib/utils";
import { RecordPanelShell } from "@/modules/admin/record-panel-shell";
import { ConfirmDialog, Field } from "@/shared/kit";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";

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

function channelLabel(t: (key: string) => string, channel: string) {
  const keys: Record<string, string> = {
    instagram: "adminMarketers.channelInstagram",
    tiktok: "adminMarketers.channelTiktok",
    facebook: "adminMarketers.channelFacebook",
    whatsapp: "adminMarketers.channelWhatsapp",
    snapchat: "adminMarketers.channelSnapchat",
    website: "adminMarketers.channelWebsite",
    other: "adminMarketers.channelOther",
  };
  return keys[channel] ? t(keys[channel]) : channel;
}

function payoutLabel(t: (key: string) => string, method: string) {
  const keys: Record<string, string> = {
    cash: "adminMarketers.payoutCash",
    shamcash: "adminMarketers.payoutShamcash",
    syriatel: "adminMarketers.payoutSyriatel",
  };
  return keys[method] ? t(keys[method]) : method;
}

function seedRates(detail: MarketerAdminDetail, defaults: MarketerDefaults) {
  const pendingNew = detail.status === "pending" && !detail.code;
  return {
    code: detail.code || (pendingNew ? `FIKRA${Math.floor(100 + Math.random() * 900)}` : ""),
    discount: String(
      pendingNew ? defaults.customerDiscountPct || 5 : detail.customerDiscountPct,
    ),
    commission: String(pendingNew ? defaults.commissionPct || 5 : detail.commissionPct),
  };
}

export function MarketerPanel({
  marketerId,
  onClose,
  onChanged,
}: {
  marketerId: string;
  onClose: () => void;
  onChanged: () => Promise<void> | void;
}) {
  const app = useApp();
  const { t } = app;
  const [detail, setDetail] = useState<MarketerAdminDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [code, setCode] = useState("");
  const [discountPct, setDiscountPct] = useState("");
  const [commissionPct, setCommissionPct] = useState("");
  const [saved, setSaved] = useState({ code: "", discount: "", commission: "" });
  const [busy, setBusy] = useState(false);
  const [leaveDialog, setLeaveDialog] = useState(false);
  const [confirm, setConfirm] = useState<"reject" | "suspend" | null>(null);

  const dirty =
    code !== saved.code || discountPct !== saved.discount || commissionPct !== saved.commission;

  const applyDetail = useCallback((next: MarketerAdminDetail, defaults: MarketerDefaults) => {
    const rates = seedRates(next, defaults);
    setDetail(next);
    setCode(rates.code);
    setDiscountPct(rates.discount);
    setCommissionPct(rates.commission);
    setSaved(rates);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [next, defaults] = await Promise.all([
        api.marketerDetail(marketerId),
        api.marketerDefaults(),
      ]);
      applyDetail(next, defaults);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("common.error"));
    } finally {
      setLoading(false);
    }
  }, [applyDetail, marketerId, t]);

  useEffect(() => {
    void load();
  }, [load]);

  const close = () => {
    if (dirty) {
      setLeaveDialog(true);
      return;
    }
    onClose();
  };

  const save = () => {
    if (!detail || busy) return;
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
      detail.status === "pending"
        ? api.approveMarketer(detail.id, input)
        : api.updateMarketer(detail.id, input);
    void call
      .then(async () => {
        toast.success(t("common.done"));
        await Promise.all([load(), onChanged()]);
      })
      .catch((error: unknown) =>
        toast.error(error instanceof Error ? error.message : t("common.error")),
      )
      .finally(() => setBusy(false));
  };

  const runConfirm = () => {
    if (!detail || !confirm || busy) return;
    setBusy(true);
    const call =
      confirm === "reject"
        ? api.rejectMarketer(detail.id)
        : api.setMarketerStatus(detail.id, "suspended");
    void call
      .then(async () => {
        toast.success(t("common.done"));
        setConfirm(null);
        await Promise.all([load(), onChanged()]);
      })
      .catch((error: unknown) =>
        toast.error(error instanceof Error ? error.message : t("common.error")),
      )
      .finally(() => setBusy(false));
  };

  const reactivate = () => {
    if (!detail || busy) return;
    setBusy(true);
    void api
      .setMarketerStatus(detail.id, "active")
      .then(async () => {
        toast.success(t("common.done"));
        await Promise.all([load(), onChanged()]);
      })
      .catch((error: unknown) =>
        toast.error(error instanceof Error ? error.message : t("common.error")),
      )
      .finally(() => setBusy(false));
  };

  const payCommission = (orders: string[]) => {
    if (!detail || busy || orders.length === 0) return;
    setBusy(true);
    void api
      .payMarketerCommissions(detail.id, orders)
      .then(async () => {
        toast.success(t("adminMarketers.markPaidDone"));
        await Promise.all([load(), onChanged(), app.reloadAdminOrders().catch(() => {})]);
      })
      .catch((error: unknown) =>
        toast.error(error instanceof Error ? error.message : t("common.error")),
      )
      .finally(() => setBusy(false));
  };

  const earnedOrders =
    detail?.orders.filter((order) => order.commissionStatus === "earned").map((order) => order.no) ??
    [];
  const canEditRates = detail?.status === "pending" || detail?.status === "active" || detail?.status === "suspended";

  return (
    <>
      <RecordPanelShell
        label={t("adminMarketers.panelTitle")}
        icon={<Handshake className="size-3.5" aria-hidden />}
        title={detail?.fullName ?? t("adminMarketers.panelTitle")}
        closeLabel={t("dock.close")}
        onClose={close}
        footer={
          detail ? (
            <>
              {detail.status === "pending" ? (
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={() => setConfirm("reject")}
                  className="h-11 min-h-11 rounded-xl px-3 text-xs font-bold text-danger md:h-10"
                >
                  {t("adminMarketers.reject")}
                </Button>
              ) : null}
              {detail.status === "active" ? (
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={() => setConfirm("suspend")}
                  className="h-11 min-h-11 rounded-xl px-3 text-xs font-bold text-danger md:h-10"
                >
                  {t("adminMarketers.suspend")}
                </Button>
              ) : null}
              {detail.status === "suspended" ? (
                <Button
                  type="button"
                  disabled={busy}
                  onClick={reactivate}
                  className="h-11 min-h-11 rounded-xl px-3 text-xs font-bold md:h-10"
                >
                  {t("adminMarketers.reactivate")}
                </Button>
              ) : null}
              {canEditRates ? (
                <Button
                  type="button"
                  disabled={busy}
                  onClick={save}
                  className="ms-auto h-11 min-h-11 rounded-xl px-4 text-xs font-extrabold md:h-10"
                >
                  {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
                  {detail.status === "pending" ? t("adminMarketers.approve") : t("common.save")}
                </Button>
              ) : null}
            </>
          ) : null
        }
      >
        {loading && !detail ? (
          <div className="flex justify-center py-8">
            <Loader2 className="size-5 animate-spin text-muted-foreground" aria-hidden />
          </div>
        ) : detail ? (
          <div className="grid gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-[11px] font-bold",
                  statusTone(detail.status),
                )}
              >
                {t(statusKey(detail.status))}
              </span>
              <span className="ltr-iso text-sm font-bold">{detail.phone}</span>
              <span className="ltr-iso ms-auto text-sm font-black">{detail.code || "—"}</span>
            </div>
            <p className="text-xs text-muted-foreground">
              {t("adminMarketers.joined")}: {app.date(detail.createdAt)}
            </p>

            <section className="rounded-2xl bg-surface-muted p-3 text-xs">
              <p className="font-bold">{t("adminMarketers.channels")}</p>
              {detail.channels.length > 0 ? (
                <p className="mt-1 flex flex-wrap gap-2 text-muted-foreground">
                  {detail.channels.map((channel) => (
                    <span key={channel}>{channelLabel(t, channel)}</span>
                  ))}
                </p>
              ) : (
                <p className="mt-1 text-muted-foreground">{t("adminMarketers.noChannels")}</p>
              )}
              {detail.profileLink ? (
                <p className="mt-2">
                  <span className="font-bold">{t("adminMarketers.profileLink")}:</span>{" "}
                  <span className="ltr-iso text-muted-foreground">{detail.profileLink}</span>
                </p>
              ) : null}
              <p className="mt-2 font-bold">{t("adminMarketers.payouts")}</p>
              {detail.payoutMethods.length > 0 ? (
                <ul className="mt-1 grid gap-1 text-muted-foreground">
                  {detail.payoutMethods.map((method) => (
                    <li key={method.k}>
                      {payoutLabel(t, method.k)}
                      {method.details?.number ? (
                        <span className="ltr-iso"> — {method.details.number}</span>
                      ) : null}
                      {detail.payoutFav === method.k ? ` (${t("adminMarketers.payoutFav")})` : ""}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 text-muted-foreground">{t("adminMarketers.noPayouts")}</p>
              )}
              <p className="mt-2 font-bold">{t("adminMarketers.contact")}</p>
              {detail.instagram || detail.whatsapp ? (
                <p className="mt-1 flex flex-wrap gap-2 text-muted-foreground">
                  {detail.instagram ? (
                    <span className="ltr-iso">Instagram: {detail.instagram}</span>
                  ) : null}
                  {detail.whatsapp ? (
                    <span className="ltr-iso">WhatsApp: {detail.whatsapp}</span>
                  ) : null}
                </p>
              ) : (
                <p className="mt-1 text-muted-foreground">{t("adminMarketers.noContact")}</p>
              )}
              {detail.note ? (
                <p className="mt-2">
                  <span className="font-bold">{t("adminMarketers.bio")}:</span> {detail.note}
                </p>
              ) : null}
            </section>

            {canEditRates ? (
              <form
                className="grid gap-3"
                onSubmit={(event) => {
                  event.preventDefault();
                  save();
                }}
              >
                <Field
                  label={t("adminMarketers.code")}
                  htmlFor="marketer-panel-code"
                  required
                  hint={t("adminMarketers.codeHint")}
                >
                  <Input
                    id="marketer-panel-code"
                    value={code}
                    onChange={(event) => setCode(event.target.value.toUpperCase())}
                    className="ltr-iso h-11 uppercase"
                  />
                </Field>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field
                    label={t("adminMarketers.discountPct")}
                    htmlFor="marketer-panel-discount"
                    required
                  >
                    <Input
                      id="marketer-panel-discount"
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
                    htmlFor="marketer-panel-commission"
                    required
                  >
                    <Input
                      id="marketer-panel-commission"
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
              </form>
            ) : null}

            <section>
              <h3 className="text-sm font-black">{t("adminMarketers.statsTitle")}</h3>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {[
                  { label: t("marketer.statsOrders"), value: String(detail.ordersCount) },
                  { label: t("marketer.statsSales"), value: app.money(detail.ordersTotalUsd) },
                  { label: t("marketer.statsPending"), value: app.money(detail.pendingUsd) },
                  { label: t("marketer.statsEarned"), value: app.money(detail.earnedUsd) },
                  { label: t("marketer.statsPaid"), value: app.money(detail.paidUsd) },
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
                {earnedOrders.length > 0 ? (
                  <Button
                    type="button"
                    size="sm"
                    disabled={busy}
                    onClick={() => payCommission(earnedOrders)}
                    className="h-11 min-h-11 rounded-lg px-2.5 text-xs font-bold md:h-8"
                  >
                    {t("adminMarketers.payAll")}
                  </Button>
                ) : null}
              </div>
              {detail.orders.length === 0 ? (
                <p className="mt-2 rounded-xl bg-surface-muted p-3 text-xs text-muted-foreground">
                  {t("adminMarketers.noOrders")}
                </p>
              ) : (
                <ul className="mt-2 grid gap-2">
                  {detail.orders.map((order) => (
                    <li
                      key={order.no}
                      className="grid gap-2 rounded-xl border p-2.5 text-xs"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="ltr-iso font-black">{order.no}</span>
                        <span className="font-bold">{order.customerName}</span>
                        <span className="text-muted-foreground">{app.date(order.createdAt)}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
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
                      </div>
                      {order.commissionStatus === "earned" ? (
                        <Button
                          type="button"
                          size="sm"
                          disabled={busy}
                          onClick={() => payCommission([order.no])}
                          className="h-11 min-h-11 rounded-lg px-2.5 text-xs font-bold md:h-8"
                        >
                          {t("adminMarketers.markPaid")}
                        </Button>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        ) : (
          <p className="rounded-xl bg-surface-muted p-3 text-xs text-muted-foreground">
            {t("common.error")}
          </p>
        )}
      </RecordPanelShell>

      <ConfirmDialog
        open={leaveDialog}
        onOpenChange={setLeaveDialog}
        title={t("editor.unsavedTitle")}
        body={t("editor.unsavedBody")}
        confirmLabel={t("dock.discard")}
        destructive
        onConfirm={onClose}
      />
      <ConfirmDialog
        open={Boolean(confirm)}
        onOpenChange={(open) => !open && setConfirm(null)}
        title={
          confirm === "reject"
            ? t("adminMarketers.rejectConfirm", { name: detail?.fullName ?? "" })
            : t("adminMarketers.suspendConfirm", { name: detail?.fullName ?? "" })
        }
        body={detail?.phone ?? ""}
        confirmLabel={
          confirm === "reject" ? t("adminMarketers.reject") : t("adminMarketers.suspend")
        }
        destructive
        onConfirm={runConfirm}
      />
    </>
  );
}
