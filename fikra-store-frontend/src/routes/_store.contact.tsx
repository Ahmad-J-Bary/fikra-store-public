import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronLeft, Clock, MapPin, MessageCircle, Phone } from "lucide-react";
import { OrderWhatsAppHandoff } from "@/modules/invoice/OrderWhatsAppHandoff";
import { StoreMap } from "@/modules/storefront/components/StoreMap";
import { useApp } from "@/shared/lib/app-state";
import { waLink } from "@/shared/lib/format";
import { STORE } from "@/shared/lib/store-config";

export const Route = createFileRoute("/_store/contact")({
  validateSearch: (search: Record<string, unknown>): { order?: string } => {
    const order = search["order"];
    return typeof order === "string" && order ? { order } : {};
  },
  head: () => ({
    meta: [
      { title: "تواصل معنا | متجر فكرة" },
      { name: "description", content: "واتساب، هاتف، عنوان وأوقات العمل — متجر فكرة." },
    ],
  }),
  component: ContactPage,
});

function ContactPage() {
  const app = useApp();
  const { t } = app;
  const { order: orderNo } = Route.useSearch();
  const order = orderNo ? app.orders.find((item) => item.no === orderNo) : undefined;
  const title = order ? t("handoff.contactTitle") : t("content.contactTitle");
  const body = order ? t("handoff.contactBody") : t("content.contactBody");
  const whatsapp = app.settings.whatsapp || STORE.whatsapp;

  return (
    <div className="mx-auto max-w-4xl px-4 pt-5">
      <nav
        aria-label={t("content.home")}
        className="flex items-center gap-1.5 text-xs text-muted-foreground"
      >
        <Link to="/" className="hover:text-foreground">
          {t("content.home")}
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden />
        <span className="font-bold text-foreground">{title}</span>
      </nav>

      <h1 className="mt-2 text-2xl font-black tracking-tight md:text-3xl">{title}</h1>
      <p className="mt-1 max-w-xl text-sm text-muted-foreground">{body}</p>

      {order && <OrderWhatsAppHandoff order={order} />}
      {orderNo && !order && (
        <p className="mt-4 rounded-2xl bg-warning-soft p-3 text-sm font-bold text-warning">
          {t("handoff.orderNotFound")} <span className="ltr-iso">{orderNo}</span>
        </p>
      )}

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="grid gap-2">
          <a
            href={waLink(t("store.whatsapp"), whatsapp)}
            target="_blank"
            rel="noreferrer"
            className="flex min-h-13 items-center gap-3 rounded-2xl bg-success px-4 text-on-success"
          >
            <MessageCircle className="size-5 shrink-0" aria-hidden />
            <span className="font-extrabold">{t("store.whatsapp")}</span>
          </a>
          <a
            href={`tel:${app.settings.phone.replace(/\s/g, "")}`}
            className="flex min-h-12 items-center gap-3 rounded-2xl border bg-card px-4 hover:bg-muted"
          >
            <Phone className="size-5 shrink-0 text-muted-foreground" aria-hidden />
            <span className="ltr-iso text-sm font-bold">{app.settings.phone}</span>
          </a>
          <a
            href={STORE.location.mapUrl}
            target="_blank"
            rel="noreferrer"
            className="flex items-start gap-3 rounded-2xl border bg-card px-4 py-3 hover:bg-muted"
          >
            <MapPin className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden />
            <div>
              <p className="text-sm font-bold">{t("content.address")}</p>
              <p className="text-xs text-muted-foreground">{app.settings.address}</p>
            </div>
          </a>
          <div className="flex items-start gap-3 rounded-2xl border bg-card px-4 py-3">
            <Clock className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden />
            <div>
              <p className="text-sm font-bold">{t("store.hours")}</p>
              <p className="text-xs text-muted-foreground">{app.settings.hours}</p>
              {app.settings.hoursNote && (
                <p className="mt-1 text-xs text-muted-foreground">{app.settings.hoursNote}</p>
              )}
            </div>
          </div>
        </div>

        <StoreMap provider={app.settings.mapProvider} className="h-72 md:h-auto md:min-h-80" />
      </div>

      <p className="mt-4 rounded-2xl bg-surface-muted p-3 text-xs text-muted-foreground">
        {t("store.footerNote")}
      </p>
    </div>
  );
}
