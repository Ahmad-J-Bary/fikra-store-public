import {
  BarChart3,
  Handshake,
  Loader2,
  Percent,
  ShoppingBag,
  Ticket,
  UserRound,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { api, type MarketerAdminDetail, type MarketerDefaults } from "@/shared/lib/api";
import { useApp } from "@/shared/lib/app-state";
import { cn } from "@/shared/lib/utils";
import { ChannelLinks } from "@/modules/admin/marketers/channel-links";
import { DayDateField } from "@/modules/admin/AdminPeriodFilter";
import { isoLocalDay, parseIsoDay } from "@/modules/admin/orders/orders-date";
import { RecordPanelShell } from "@/modules/admin/record-panel-shell";
import { WhatsAppHeaderLink } from "@/modules/admin/whatsapp-header-link";
import { ConfirmDialog, Field, PanelSection, SwitchRow } from "@/shared/kit";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { RadioGroup, RadioGroupItem } from "@/shared/ui/radio-group";
import {
  validateMarketerRates,
  type MarketerRateErrorKey,
  type MarketerRateField,
} from "@/modules/admin/marketers/marketer-panel-validate";

type PanelSectionKey = "details" | "personal" | "code" | "stats" | "orders";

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
    telegram: "adminMarketers.channelTelegram",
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

function toDayInput(iso?: string | null) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return isoLocalDay(date);
}

function fromDayEnd(value: string) {
  const date = parseIsoDay(value.trim());
  if (!date) return null;
  date.setHours(23, 59, 59, 999);
  return date.toISOString();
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
    ends: toDayInput(detail.codeEndsAt),
  };
}

function DetailField({
  label,
  value,
  inline,
  muted,
}: {
  label: string;
  value: string;
  inline?: boolean;
  muted?: boolean;
}) {
  if (inline) {
    return (
      <div className="flex min-w-0 items-baseline justify-between gap-3">
        <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
        <dd
          className={cn(
            "min-w-0 text-end text-sm font-medium tabular-nums",
            muted ? "text-muted-foreground line-through" : "text-foreground",
          )}
        >
          {value}
        </dd>
      </div>
    );
  }
  return (
    <div className="grid min-w-0 gap-1">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="whitespace-pre-wrap break-words text-sm font-medium leading-relaxed text-foreground">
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
  editNonce = 0,
  refreshNonce = 0,
  onClose,
  onChanged,
  onReject,
  onSuspend,
  onReactivate,
}: {
  marketerId: string;
  editNonce?: number;
  refreshNonce?: number;
  onClose: () => void;
  onChanged: () => Promise<void> | void;
  onReject: (row: MarketerAdminDetail) => void;
  onSuspend: (row: MarketerAdminDetail) => void;
  onReactivate: (row: MarketerAdminDetail) => void;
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
  const [editing, setEditing] = useState(editNonce > 0);
  const [leaveDialog, setLeaveDialog] = useState(false);
  const [leaveIntent, setLeaveIntent] = useState<"close" | "view">("close");
  const [openSection, setOpenSection] = useState<PanelSectionKey | null>(
    editNonce > 0 ? "personal" : "details",
  );
  const sectionProps = (key: PanelSectionKey) => ({
    open: openSection === key,
    onOpenChange: (open: boolean) => setOpenSection(open ? key : null),
  });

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
    setEditing(editNonce > 0);
    setOpenSection(editNonce > 0 ? "personal" : "details");
    void load();
  }, [editNonce, load]);

  useEffect(() => {
    if (refreshNonce === 0) return;
    void load();
  }, [load, refreshNonce]);

  useEffect(() => {
    setOpenSection(editing ? "personal" : "details");
  }, [editing]);

  const revertRates = () => {
    setCode(saved.code);
    setDiscountPct(saved.discount);
    setCommissionPct(saved.commission);
    setPersonalPct(saved.personal);
    setPersonalEnabled(saved.personalEnabled);
    setCodeActive(saved.codeActive);
    setCodeLimited(saved.codeLimited);
    setCodeEnds(saved.ends);
    setErrors({});
  };

  const close = () => {
    if (dirty) {
      setLeaveIntent("close");
      setLeaveDialog(true);
      return;
    }
    onClose();
  };

  const cancelEdit = () => {
    if (dirty) {
      setLeaveIntent("view");
      setLeaveDialog(true);
      return;
    }
    setEditing(false);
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
      if (first) {
        setOpenSection(first === "personal" ? "personal" : "code");
        window.setTimeout(() => document.getElementById(RATE_FIELD_IDS[first])?.focus(), 0);
      }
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
      codeEndsAt: codeLimited ? fromDayEnd(codeEnds) : null,
    };
    const call =
      detail.status === "pending"
        ? api.approveMarketer(detail.id, input)
        : api.updateMarketer(detail.id, input);
    void call
      .then(async () => {
        toast.success(t("common.done"));
        setEditing(false);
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
  return (
    <>
      <RecordPanelShell
        label={t("adminMarketers.panelTitle")}
        icon={<Handshake className="size-3.5" aria-hidden />}
        title={
          editing
            ? detail?.status === "pending"
              ? t("adminMarketers.approveTitle")
              : t("adminMarketers.editTitle")
            : (detail?.fullName ?? t("adminMarketers.panelTitle"))
        }
        closeLabel={t("dock.close")}
        onClose={close}
        headerAction={
          detail ? (
            <WhatsAppHeaderLink phone={detail.phone} label={t("customers.contactWhatsapp")} />
          ) : null
        }
        footer={
          detail && editing ? (
            <>
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={cancelEdit}
                className="h-11 min-h-11 rounded-xl px-3 text-xs font-bold md:h-10"
              >
                {t("common.cancel")}
              </Button>
              <Button
                type="button"
                disabled={busy}
                onClick={save}
                className="ms-auto h-11 min-h-11 rounded-xl px-4 text-xs font-bold md:h-10"
              >
                {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
                {detail.status === "pending" ? t("adminMarketers.approve") : t("common.save")}
              </Button>
            </>
          ) : detail && detail.status !== "rejected" ? (
            <>
              {detail.status === "pending" ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={busy}
                    onClick={() => onReject(detail)}
                    className="h-11 min-h-11 rounded-xl px-3 text-xs font-bold text-danger md:h-10"
                  >
                    {t("adminMarketers.reject")}
                  </Button>
                  <Button
                    type="button"
                    disabled={busy}
                    onClick={() => setEditing(true)}
                    className="ms-auto h-11 min-h-11 rounded-xl px-4 text-xs font-bold md:h-10"
                  >
                    {t("adminMarketers.approve")}
                  </Button>
                </>
              ) : null}
              {detail.status === "active" ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={busy}
                    onClick={() => onSuspend(detail)}
                    className="h-11 min-h-11 rounded-xl px-3 text-xs font-bold text-danger md:h-10"
                  >
                    {t("adminMarketers.suspend")}
                  </Button>
                  <Button
                    type="button"
                    disabled={busy}
                    onClick={() => setEditing(true)}
                    className="ms-auto h-11 min-h-11 rounded-xl px-4 text-xs font-bold md:h-10"
                  >
                    {t("adminMarketers.editShort")}
                  </Button>
                </>
              ) : null}
              {detail.status === "suspended" ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={busy}
                    onClick={() => onReactivate(detail)}
                    className="h-11 min-h-11 rounded-xl px-3 text-xs font-bold md:h-10"
                  >
                    {t("adminMarketers.reactivate")}
                  </Button>
                  <Button
                    type="button"
                    disabled={busy}
                    onClick={() => setEditing(true)}
                    className="ms-auto h-11 min-h-11 rounded-xl px-4 text-xs font-bold md:h-10"
                  >
                    {t("adminMarketers.editShort")}
                  </Button>
                </>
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
          <div className="grid min-w-0 gap-2.5">
            {editing ? null : (
              <PanelSection
                icon={<UserRound className="size-3.5" aria-hidden />}
                title={t("adminMarketers.details")}
                {...sectionProps("details")}
              >
                <dl className="grid gap-3.5">
                  <div className="grid min-w-0 gap-1">
                    <dt className="text-xs font-medium text-muted-foreground">
                      {t("adminMarketers.channels")}
                    </dt>
                    <dd>
                      <ChannelLinks
                        channels={detail.channels}
                        profileLink={detail.profileLink}
                        label={(channel) => channelLabel(t, channel)}
                        emptyLabel={t("adminMarketers.noChannels")}
                        linkLabel={t("adminMarketers.profileLink")}
                      />
                    </dd>
                  </div>
                  <DetailField label={t("adminMarketers.payouts")} value={payoutsValue} />
                  <DetailField label={t("adminMarketers.bio")} value={detail.note || "—"} />
                </dl>
              </PanelSection>
            )}

            {editing && canEditRates ? (
              <form
                className="grid min-w-0 gap-2.5"
                onSubmit={(event) => {
                  event.preventDefault();
                  save();
                }}
              >
                <PanelSection
                  icon={<Percent className="size-3.5" aria-hidden />}
                  title={t("adminMarketers.personalSection")}
                  badge={
                    personalEnabled
                      ? t("adminMarketers.personalOn")
                      : t("adminMarketers.personalOff")
                  }
                  badgeClassName={
                    personalEnabled
                      ? "bg-success-soft text-success"
                      : "bg-muted text-muted-foreground"
                  }
                  {...sectionProps("personal")}
                >
                  <SwitchRow
                    label={t("adminMarketers.personalEnabled")}
                    checked={personalEnabled}
                    onChange={setPersonalEnabled}
                  />
                  <Field
                    inline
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
                      className="ltr-iso ms-auto h-11 w-24 shrink-0 tabular-nums"
                    />
                  </Field>
                </PanelSection>

                <PanelSection
                  icon={<Ticket className="size-3.5" aria-hidden />}
                  title={t("adminMarketers.codeSection")}
                  badge={codeActive ? t("adminMarketers.codeOn") : t("adminMarketers.codeOff")}
                  badgeClassName={
                    codeActive ? "bg-success-soft text-success" : "bg-muted text-muted-foreground"
                  }
                  {...sectionProps("code")}
                >
                  <Field
                    inline
                    label={t("adminMarketers.code")}
                    htmlFor="marketer-panel-code"
                    required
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
                      className="ltr-iso ms-auto h-11 min-w-0 flex-1 uppercase"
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
                    <div className="grid gap-1.5">
                      <DayDateField
                        id="marketer-panel-ends"
                        label={t("adminMarketers.codeEnds")}
                        value={codeEnds}
                        emptyLabel={t("adminOrders.pickDate")}
                        formatDate={(iso) => app.date(iso)}
                        invalid={Boolean(errors.ends)}
                        className="w-full lg:w-full"
                        onChange={(day) => {
                          setCodeEnds(day);
                          clearError("ends");
                        }}
                      />
                      {fieldError("ends") ? (
                        <p role="alert" className="text-xs font-bold text-danger">
                          {fieldError("ends")}
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                </PanelSection>
              </form>
            ) : (
              <>
                <PanelSection
                  icon={<Percent className="size-3.5" aria-hidden />}
                  title={t("adminMarketers.personalSection")}
                  badge={
                    detail.personalDiscountEnabled
                      ? t("adminMarketers.personalOn")
                      : t("adminMarketers.personalOff")
                  }
                  badgeClassName={
                    detail.personalDiscountEnabled
                      ? "bg-success-soft text-success"
                      : "bg-muted text-muted-foreground"
                  }
                  {...sectionProps("personal")}
                >
                  <dl className="grid gap-2">
                    <DetailField
                      inline
                      label={t("adminMarketers.personalEnabled")}
                      value={
                        detail.personalDiscountEnabled
                          ? t("common.yes")
                          : t("adminMarketers.personalOff")
                      }
                    />
                    <DetailField
                      inline
                      muted={!detail.personalDiscountEnabled}
                      label={t("adminMarketers.personalPct")}
                      value={
                        detail.personalDiscountEnabled
                          ? `${detail.personalDiscountPct ?? 0}%`
                          : t("adminMarketers.personalOff")
                      }
                    />
                  </dl>
                </PanelSection>
                <PanelSection
                  icon={<Ticket className="size-3.5" aria-hidden />}
                  title={t("adminMarketers.codeSection")}
                  badge={
                    detail.codeActive === false
                      ? t("adminMarketers.codeOff")
                      : t("adminMarketers.codeOn")
                  }
                  badgeClassName={
                    detail.codeActive === false
                      ? "bg-muted text-muted-foreground"
                      : "bg-success-soft text-success"
                  }
                  {...sectionProps("code")}
                >
                  <dl className="grid gap-2">
                    <DetailField
                      inline
                      muted={detail.codeActive === false}
                      label={t("adminMarketers.code")}
                      value={detail.code || "—"}
                    />
                    <DetailField
                      inline
                      label={t("adminMarketers.discountPct")}
                      value={`${detail.customerDiscountPct}%`}
                    />
                    <DetailField
                      inline
                      label={t("adminMarketers.commissionPct")}
                      value={`${detail.commissionPct}%`}
                    />
                    <DetailField
                      inline
                      label={t("adminMarketers.codeActive")}
                      value={
                        detail.codeActive === false
                          ? t("adminMarketers.codeOff")
                          : t("adminMarketers.codeOn")
                      }
                    />
                    <DetailField
                      inline
                      label={t("adminMarketers.codeWindow")}
                      value={
                        detail.codeEndsAt
                          ? app.date(detail.codeEndsAt)
                          : t("adminMarketers.codeUnlimited")
                      }
                    />
                  </dl>
                </PanelSection>
              </>
            )}

            {editing ? null : (
              <>
                <PanelSection
                  icon={<BarChart3 className="size-3.5" aria-hidden />}
                  title={t("adminMarketers.statsTitle")}
                  {...sectionProps("stats")}
                >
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
                        <p className="text-xs font-medium text-muted-foreground">{item.label}</p>
                        <p className="ltr-iso mt-1 text-sm font-bold tabular-nums">{item.value}</p>
                      </div>
                    ))}
                  </div>
                </PanelSection>

                <PanelSection
                  icon={<ShoppingBag className="size-3.5" aria-hidden />}
                  title={t("adminMarketers.ordersTitle")}
                  {...sectionProps("orders")}
                >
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
                            <span className="ltr-iso font-bold tabular-nums">{order.no}</span>
                            <span className="font-bold">{order.customerName}</span>
                            <span className="text-muted-foreground">
                              {app.date(order.createdAt)}
                            </span>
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
                </PanelSection>
              </>
            )}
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
        onConfirm={() => {
          setLeaveDialog(false);
          if (leaveIntent === "view") {
            revertRates();
            setEditing(false);
            return;
          }
          onClose();
        }}
      />
    </>
  );
}
