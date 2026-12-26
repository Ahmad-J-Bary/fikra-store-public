import { Handshake, Loader2 } from "lucide-react";
import { useCallback, useEffect, useState, type ReactNode } from "react";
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
import { ConfirmDialog, Field, SwitchRow } from "@/shared/kit";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { RadioGroup, RadioGroupItem } from "@/shared/ui/radio-group";
import {
  validateMarketerRates,
  type MarketerRateErrorKey,
  type MarketerRateField,
} from "@/modules/admin/marketers/marketer-panel-validate";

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

function toLocalInput(iso?: string | null) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function fromLocalInput(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const date = new Date(trimmed);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function seedRates(detail: MarketerAdminDetail, defaults: MarketerDefaults) {
  const pendingNew = detail.status === "pending" && !detail.code;
  return {
    code: detail.code || (pendingNew ? `FIKRA${Math.floor(100 + Math.random() * 900)}` : ""),
    discount: String(pendingNew ? defaults.customerDiscountPct || 5 : detail.customerDiscountPct),
    commission: String(pendingNew ? defaults.commissionPct || 5 : detail.commissionPct),
    personal: String(detail.personalDiscountPct ?? 0),
    personalEnabled: Boolean(detail.personalDiscountEnabled),
    codeActive: detail.codeActive ?? true,
    codeLimited: Boolean(detail.codeEndsAt),
    ends: toLocalInput(detail.codeEndsAt),
  };
}

function PanelBlock({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid min-w-0 gap-3 rounded-2xl border bg-card p-3">
      <h3 className="text-xs font-black">{title}</h3>
      {children}
    </section>
  );
}

function DetailField({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid min-w-0 gap-1">
      <dt className="text-xs font-bold text-muted-foreground">{label}</dt>
      <dd className="whitespace-pre-wrap break-words text-sm font-bold leading-relaxed text-foreground">
        {value}
      </dd>
    </div>
  );
}

const RATE_FIELD_IDS: Record<MarketerRateField, string> = {
  code: "marketer-panel-code",
  discount: "marketer-panel-discount",
  commission: "marketer-panel-commission",
  personal: "marketer-panel-personal",
  ends: "marketer-panel-ends",
};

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
  const [personalPct, setPersonalPct] = useState("0");
  const [personalEnabled, setPersonalEnabled] = useState(false);
  const [codeActive, setCodeActive] = useState(true);
  const [codeLimited, setCodeLimited] = useState(false);
  const [codeEnds, setCodeEnds] = useState("");
  const [saved, setSaved] = useState({
    code: "",
    discount: "",
    commission: "",
    personal: "0",
    personalEnabled: false,
    codeActive: true,
    codeLimited: false,
    ends: "",
  });
  const [errors, setErrors] = useState<Partial<Record<MarketerRateField, MarketerRateErrorKey>>>(
    {},
  );
  const [busy, setBusy] = useState(false);
  const [leaveDialog, setLeaveDialog] = useState(false);
  const [confirm, setConfirm] = useState<"reject" | "suspend" | null>(null);

  const dirty =
    code !== saved.code ||
    discountPct !== saved.discount ||
    commissionPct !== saved.commission ||
    personalPct !== saved.personal ||
    personalEnabled !== saved.personalEnabled ||
    codeActive !== saved.codeActive ||
    codeLimited !== saved.codeLimited ||
    codeEnds !== saved.ends;

  const applyDetail = useCallback((next: MarketerAdminDetail, defaults: MarketerDefaults) => {
    const rates = seedRates(next, defaults);
    setDetail(next);
    setCode(rates.code);
    setDiscountPct(rates.discount);
    setCommissionPct(rates.commission);
    setPersonalPct(rates.personal);
    setPersonalEnabled(rates.personalEnabled);
    setCodeActive(rates.codeActive);
    setCodeLimited(rates.codeLimited);
    setCodeEnds(rates.ends);
    setSaved(rates);
    setErrors({});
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

  const clearError = (field: MarketerRateField) => {
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  };

  const fieldError = (field: MarketerRateField) =>
    errors[field] ? t(`adminMarketers.${errors[field]}`) : undefined;

  const save = () => {
    if (!detail || busy) return;
    const checked = validateMarketerRates({
      code,
      discountPct,
      commissionPct,
      personalPct,
      codeLimited,
      codeEnds,
    });
    if (!checked.ok) {
      setErrors(checked.errors);
      const first = (["code", "discount", "commission", "personal", "ends"] as const).find(
        (field) => checked.errors[field],
      );
      if (first) document.getElementById(RATE_FIELD_IDS[first])?.focus();
      return;
    }
    setErrors({});
    setBusy(true);
    const input = {
      code: checked.values.code,
      customerDiscountPct: checked.values.customerDiscountPct,
      commissionPct: checked.values.commissionPct,
      personalDiscountPct: checked.values.personalDiscountPct,
      personalDiscountEnabled: personalEnabled,
      codeActive,
      codeStartsAt: null,
      codeEndsAt: codeLimited ? fromLocalInput(codeEnds) : null,
    };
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
    detail?.orders
      .filter((order) => order.commissionStatus === "earned")
      .map((order) => order.no) ?? [];
  const canEditRates =
    detail?.status === "pending" || detail?.status === "active" || detail?.status === "suspended";

  const channelsValue =
    detail && detail.channels.length > 0
      ? detail.channels.map((channel) => channelLabel(t, channel)).join(" · ")
      : t("adminMarketers.noChannels");
  const payoutsValue =
    detail && detail.payoutMethods.length > 0
      ? detail.payoutMethods
          .map((method) => {
            const number = method.details?.number ? ` — ${method.details.number}` : "";
            const fav = detail.payoutFav === method.k ? ` (${t("adminMarketers.payoutFav")})` : "";
            return `${payoutLabel(t, method.k)}${number}${fav}`;
          })
          .join("\n")
      : t("adminMarketers.noPayouts");
  const contactValue =
    detail && (detail.instagram || detail.whatsapp)
      ? [
          detail.instagram ? `Instagram: ${detail.instagram}` : null,
          detail.whatsapp ? `WhatsApp: ${detail.whatsapp}` : null,
        ]
          .filter(Boolean)
          .join("\n")
      : t("adminMarketers.noContact");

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
          <div className="grid min-w-0 gap-3">
            <div className="grid gap-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[11px] font-bold",
                    statusTone(detail.status),
                  )}
                >
                  {t(statusKey(detail.status))}
                </span>
                <span className="ltr-iso text-sm font-bold tabular-nums">{detail.phone}</span>
                <span className="ltr-iso ms-auto text-sm font-black">{detail.code || "—"}</span>
              </div>
              <p className="text-xs text-muted-foreground">
                {t("adminMarketers.joined")}: {app.date(detail.createdAt)}
              </p>
            </div>

            <section className="rounded-2xl border bg-surface-muted p-3.5">
              <h3 className="text-xs font-black">{t("adminMarketers.details")}</h3>
              <dl className="mt-3 grid gap-3.5">
                <DetailField label={t("adminMarketers.channels")} value={channelsValue} />
                <DetailField
                  label={t("adminMarketers.profileLink")}
                  value={detail.profileLink || "—"}
                />
                <DetailField label={t("adminMarketers.payouts")} value={payoutsValue} />
                <DetailField label={t("adminMarketers.contact")} value={contactValue} />
                <DetailField label={t("adminMarketers.bio")} value={detail.note || "—"} />
              </dl>
            </section>

            {canEditRates ? (
              <form
                className="grid min-w-0 gap-3"
                onSubmit={(event) => {
                  event.preventDefault();
                  save();
                }}
              >
                <PanelBlock title={t("adminMarketers.codeSection")}>
                  <Field
                    label={t("adminMarketers.code")}
                    htmlFor="marketer-panel-code"
                    required
                    hint={t("adminMarketers.codeHint")}
                    error={fieldError("code")}
                  >
                    <Input
                      id="marketer-panel-code"
                      value={code}
                      aria-invalid={Boolean(errors.code) || undefined}
                      onChange={(event) => {
                        setCode(event.target.value.toUpperCase());
                        clearError("code");
                      }}
                      className="ltr-iso h-11 w-full min-w-0 uppercase"
                    />
                  </Field>
                  <Field
                    inline
                    label={t("adminMarketers.discountPct")}
                    htmlFor="marketer-panel-discount"
                    required
                    error={fieldError("discount")}
                  >
                    <Input
                      id="marketer-panel-discount"
                      type="number"
                      min={1}
                      max={100}
                      step="0.5"
                      value={discountPct}
                      aria-invalid={Boolean(errors.discount) || undefined}
                      onChange={(event) => {
                        setDiscountPct(event.target.value);
                        clearError("discount");
                      }}
                      className="ltr-iso ms-auto h-11 w-24 shrink-0 tabular-nums"
                    />
                  </Field>
                  <Field
                    inline
                    label={t("adminMarketers.commissionPct")}
                    htmlFor="marketer-panel-commission"
                    required
                    error={fieldError("commission")}
                  >
                    <Input
                      id="marketer-panel-commission"
                      type="number"
                      min={0}
                      max={100}
                      step="0.5"
                      value={commissionPct}
                      aria-invalid={Boolean(errors.commission) || undefined}
                      onChange={(event) => {
                        setCommissionPct(event.target.value);
                        clearError("commission");
                      }}
                      className="ltr-iso ms-auto h-11 w-24 shrink-0 tabular-nums"
                    />
                  </Field>
                  <SwitchRow
                    label={t("adminMarketers.codeActive")}
                    checked={codeActive}
                    onChange={setCodeActive}
                  />
                  <RadioGroup
                    value={codeLimited ? "limited" : "unlimited"}
                    onValueChange={(value) => {
                      setCodeLimited(value === "limited");
                      if (value !== "limited") clearError("ends");
                    }}
                    dir="rtl"
                    aria-label={t("adminMarketers.codeWindow")}
                    className="grid grid-cols-2 gap-2"
                  >
                    {(
                      [
                        ["unlimited", t("adminMarketers.codeUnlimited")],
                        ["limited", t("adminMarketers.codeLimited")],
                      ] as const
                    ).map(([value, label]) => (
                      <label
                        key={value}
                        className={cn(
                          "relative flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border bg-surface px-2 py-2.5 md:min-h-0 md:py-1.5",
                          (value === "limited") === codeLimited && "border-primary bg-accent/30",
                        )}
                      >
                        <RadioGroupItem value={value} aria-label={label} />
                        <span className="text-xs font-bold md:text-[11px]">{label}</span>
                      </label>
                    ))}
                  </RadioGroup>
                  {codeLimited ? (
                    <Field
                      label={t("adminMarketers.codeEnds")}
                      htmlFor="marketer-panel-ends"
                      required
                      error={fieldError("ends")}
                    >
                      <Input
                        id="marketer-panel-ends"
                        type="datetime-local"
                        value={codeEnds}
                        aria-invalid={Boolean(errors.ends) || undefined}
                        onChange={(event) => {
                          setCodeEnds(event.target.value);
                          clearError("ends");
                        }}
                        className="ltr-iso h-11 w-full min-w-0"
                      />
                    </Field>
                  ) : null}
                </PanelBlock>

                <PanelBlock title={t("adminMarketers.personalSection")}>
                  <SwitchRow
                    label={t("adminMarketers.personalEnabled")}
                    checked={personalEnabled}
                    onChange={setPersonalEnabled}
                  />
                  <Field
                    label={t("adminMarketers.personalPct")}
                    htmlFor="marketer-panel-personal"
                    error={fieldError("personal")}
                  >
                    <Input
                      id="marketer-panel-personal"
                      type="number"
                      min={0}
                      max={100}
                      step="0.5"
                      value={personalPct}
                      aria-invalid={Boolean(errors.personal) || undefined}
                      onChange={(event) => {
                        setPersonalPct(event.target.value);
                        clearError("personal");
                      }}
                      className="ltr-iso h-11 w-full min-w-0 tabular-nums"
                    />
                  </Field>
                </PanelBlock>
              </form>
            ) : null}

            <PanelBlock title={t("adminMarketers.statsTitle")}>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: t("marketer.statsOrders"), value: String(detail.ordersCount) },
                  { label: t("marketer.statsSales"), value: app.money(detail.ordersTotalUsd) },
                  { label: t("marketer.statsPending"), value: app.money(detail.pendingUsd) },
                  { label: t("marketer.statsEarned"), value: app.money(detail.earnedUsd) },
                  { label: t("marketer.statsPaid"), value: app.money(detail.paidUsd) },
                ].map((item, index) => (
                  <div
                    key={item.label}
                    className={cn(
                      "rounded-xl border bg-surface p-2.5",
                      index === 4 && "col-span-2",
                    )}
                  >
                    <p className="text-[11px] font-bold text-muted-foreground">{item.label}</p>
                    <p className="ltr-iso mt-1 text-sm font-black tabular-nums">{item.value}</p>
                  </div>
                ))}
              </div>
            </PanelBlock>

            <PanelBlock title={t("adminMarketers.ordersTitle")}>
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
              {detail.orders.length === 0 ? (
                <p className="rounded-xl bg-surface-muted p-3 text-xs text-muted-foreground">
                  {t("adminMarketers.noOrders")}
                </p>
              ) : (
                <ul className="grid gap-2">
                  {detail.orders.map((order) => (
                    <li key={order.no} className="grid gap-2 rounded-xl border p-2.5 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="ltr-iso font-black tabular-nums">{order.no}</span>
                        <span className="font-bold">{order.customerName}</span>
                        <span className="text-muted-foreground">{app.date(order.createdAt)}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="ltr-iso font-bold tabular-nums">
                          {app.money(order.totalUsd)}
                        </span>
                        <span className="ltr-iso rounded-full bg-success-soft px-2 py-0.5 font-bold tabular-nums text-success">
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
            </PanelBlock>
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
