import { MessageCircle, Store } from "lucide-react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { RecordPanelShell } from "@/modules/admin/record-panel-shell";
import { useApp } from "@/shared/lib/app-state";
import { waLink } from "@/shared/lib/format";
import { phoneDigits } from "@/shared/lib/phone";
import type { MerchantApplication } from "@/shared/lib/api";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";

function statusLabel(t: (key: string) => string, status: MerchantApplication["status"]) {
  if (status === "approved") return t("customers.applicationApproved");
  if (status === "rejected") return t("customers.applicationRejected");
  return t("customers.applicationPending");
}

function statusTone(status: MerchantApplication["status"]) {
  if (status === "approved") return "bg-success-soft text-success";
  if (status === "rejected") return "bg-danger-soft text-danger";
  return "bg-accent text-accent-foreground";
}

function DetailField({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-1">
      <dt className="text-xs font-bold text-muted-foreground">{label}</dt>
      <dd className="whitespace-pre-wrap text-sm font-bold leading-relaxed text-foreground">
        {value}
      </dd>
    </div>
  );
}

export function ApplicationPanel({
  application,
  onClose,
  onReject,
}: {
  application: MerchantApplication;
  onClose: () => void;
  onReject: (application: MerchantApplication) => void;
}) {
  const app = useApp();
  const { t } = app;
  const navigate = useNavigate();
  const match = app.customers.find(
    (customer) => phoneDigits(customer.phone) === phoneDigits(application.phone),
  );
  const name = application.fullName || application.phone;
  const whatsapp = application.whatsapp || application.phone;

  const approve = (tier: "half" | "wholesale") => {
    void app
      .setCustomerTier(match?.phone ?? application.phone, tier)
      .then(() => toast.success(t("customers.approveDone")))
      .catch(() => toast.error(t("common.error")));
  };

  return (
    <RecordPanelShell
      label={t("customers.applicationPanelTitle")}
      icon={<Store className="size-3.5" aria-hidden />}
      title={name}
      closeLabel={t("dock.close")}
      onClose={onClose}
      footer={
        application.status === "pending" ? (
          <>
            <Button
              type="button"
              variant="outline"
              className="h-11 min-h-11 rounded-xl px-3 text-xs font-bold text-danger md:h-10"
              onClick={() => onReject(application)}
            >
              {t("customers.rejectApplication")}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-11 min-h-11 rounded-xl px-3 text-xs font-bold md:h-10"
              onClick={() => approve("half")}
            >
              {t("customers.approveHalf")}
            </Button>
            <Button
              type="button"
              className="h-11 min-h-11 rounded-xl px-3 text-xs font-bold md:h-10"
              onClick={() => approve("wholesale")}
            >
              {t("customers.approveWholesale")}
            </Button>
          </>
        ) : null
      }
    >
      <div className="grid gap-4">
        <div className="grid gap-1.5">
          <div className="flex items-start justify-between gap-3">
            <p className="ltr-iso text-base font-black tabular-nums tracking-wide">{whatsapp}</p>
            <span
              className={cn(
                "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold",
                statusTone(application.status),
              )}
            >
              {statusLabel(t, application.status)}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            {app.date(application.createdAt || application.updatedAt)}
          </p>
        </div>

        <dl className="grid gap-3.5 rounded-2xl border bg-surface-muted p-3.5">
          <DetailField label={t("customers.storeName")} value={application.storeName || "—"} />
          <DetailField label={t("merchant.address")} value={application.city || "—"} />
          <DetailField label={t("customers.appNote")} value={application.note || "—"} />
        </dl>

        {application.status === "rejected" && application.rejectionReason ? (
          <p className="rounded-xl bg-danger-soft p-3 text-sm font-bold leading-relaxed text-danger">
            {application.rejectionReason}
          </p>
        ) : null}

        {application.status === "pending" ? (
          <p className="rounded-xl bg-accent/60 px-3 py-2.5 text-xs font-bold leading-relaxed text-accent-foreground">
            {t("customers.approveHint")}
          </p>
        ) : null}

        <div className="grid gap-2">
          <a
            href={waLink(`${t("customers.applicationTitle")} — ${name}`, whatsapp)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-success px-3 text-sm font-bold text-on-success"
          >
            <MessageCircle className="size-4" aria-hidden />
            {t("customers.contactWhatsapp")}
          </a>
          {match ? (
            <button
              type="button"
              onClick={() =>
                void navigate({ to: "/admin/customers", search: { customer: match.id } })
              }
              className="inline-flex min-h-11 items-center justify-center rounded-xl border bg-surface px-3 text-sm font-bold hover:bg-muted"
            >
              {t("customers.openCustomer")}
            </button>
          ) : null}
        </div>
      </div>
    </RecordPanelShell>
  );
}
