import { Check, Copy, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import type { MarketerMe } from "@/shared/lib/api";
import { useApp } from "@/shared/lib/app-state";
import { cn } from "@/shared/lib/utils";
import { Money } from "@/shared/kit";
import { Button } from "@/shared/ui/button";

function commissionKey(status: string): string {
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

export function MarketerDashboard({ me }: { me: MarketerMe }) {
  const app = useApp();
  const { t } = app;

  return (
    <div className="grid gap-3">
      <section className="rounded-3xl border bg-card p-4">
        <p className="text-xs font-bold text-muted-foreground">{t("marketer.personalTitle")}</p>
        <p className="mt-1 text-sm font-black">
          {me.personalDiscountEnabled
            ? `${t("marketer.personalDiscount")}: ${me.personalDiscountPct}%`
            : t("marketer.personalOff")}
        </p>
      </section>

      <section className="rounded-3xl border bg-card p-4">
        <p className="text-xs font-bold text-muted-foreground">{t("marketer.referralTitle")}</p>
        {me.codeActive ? (
          <>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-muted-foreground">{t("marketer.myCode")}</p>
                <p className="ltr-iso mt-1 text-3xl font-black tracking-widest">{me.code}</p>
                <p className="mt-1 text-xs font-bold text-muted-foreground">
                  {t("marketer.codeOn")}
                  {" · "}
                  {me.codeStartsAt || me.codeEndsAt
                    ? `${me.codeStartsAt ? app.date(me.codeStartsAt, true) : "—"} → ${me.codeEndsAt ? app.date(me.codeEndsAt, true) : "—"}`
                    : t("marketer.codeOpen")}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  onClick={() => {
                    void navigator.clipboard
                      .writeText(me.code)
                      .then(() => toast.success(t("marketer.copied")))
                      .catch(() => toast.error(t("common.error")));
                  }}
                  className="h-11 rounded-xl font-extrabold"
                >
                  <Copy className="size-4" aria-hidden />
                  {t("marketer.copy")}
                </Button>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(t("marketer.shareText", { code: me.code }))}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-success px-4 text-sm font-bold text-on-success"
                >
                  <MessageCircle className="size-4" aria-hidden />
                  {t("marketer.shareWhatsapp")}
                </a>
              </div>
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <div className="rounded-2xl bg-surface-muted p-3 text-sm">
                <span className="block text-xs text-muted-foreground">{t("marketer.customerDiscount")}</span>
                <span className="ltr-iso text-lg font-black">{me.customerDiscountPct}%</span>
              </div>
              <div className="rounded-2xl bg-surface-muted p-3 text-sm">
                <span className="block text-xs text-muted-foreground">{t("marketer.myCommission")}</span>
                <span className="ltr-iso text-lg font-black">{me.commissionPct}%</span>
              </div>
            </div>
          </>
        ) : (
          <p className="mt-2 text-sm font-black">{t("marketer.codeOff")}</p>
        )}
      </section>

      <section className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {[
          {
            label: t("marketer.statsOrders"),
            value: <span className="ltr-iso">{me.stats.ordersCount}</span>,
          },
          { label: t("marketer.statsSales"), value: <Money usd={me.stats.ordersTotalUsd} /> },
          { label: t("marketer.statsPending"), value: <Money usd={me.stats.pendingUsd} /> },
          { label: t("marketer.statsEarned"), value: <Money usd={me.stats.earnedUsd} /> },
          { label: t("marketer.statsPaid"), value: <Money usd={me.stats.paidUsd} /> },
        ].map((item) => (
          <div key={item.label} className="rounded-2xl border bg-card p-3">
            <p className="text-[11px] font-bold text-muted-foreground">{item.label}</p>
            <p className="mt-1 text-base font-black">{item.value}</p>
          </div>
        ))}
      </section>

      <section>
        <h3 className="font-black">{t("marketer.ordersTitle")}</h3>
        {me.orders.length === 0 ? (
          <div className="mt-2 rounded-2xl border bg-card p-5 text-center">
            <p className="text-sm font-bold">{t("marketer.ordersEmpty")}</p>
            <p className="mt-1 text-xs text-muted-foreground">{t("marketer.ordersEmptyBody")}</p>
          </div>
        ) : (
          <ul className="mt-2 grid gap-2">
            {me.orders.map((order) => (
              <li
                key={order.no}
                className="flex flex-wrap items-center gap-2 rounded-2xl border bg-card p-3 text-sm"
              >
                <span className="ltr-iso font-black">{order.no}</span>
                <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-bold">
                  {t(`status.${order.status}`)}
                </span>
                <span className="text-xs text-muted-foreground">{app.date(order.createdAt)}</span>
                <span className="ms-auto font-bold">
                  <Money usd={order.totalUsd} />
                </span>
                <span className="rounded-full bg-success-soft px-2 py-0.5 text-xs font-bold text-success">
                  <Money usd={order.commissionUsd} />
                </span>
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[11px] font-bold",
                    order.commissionStatus === "paid"
                      ? "bg-success-soft text-success"
                      : order.commissionStatus === "void"
                        ? "bg-muted text-muted-foreground"
                        : "bg-accent text-accent-foreground",
                  )}
                >
                  {order.commissionStatus === "paid" && (
                    <Check className="me-1 inline size-3" aria-hidden />
                  )}
                  {t(commissionKey(order.commissionStatus))}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}