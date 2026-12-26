import { useEffect, useState } from "react";
import { toast } from "sonner";
import { OrderWhatsAppHandoff as OrderWhatsAppHandoffView } from "@fikra/ui";
import { useApp } from "@/shared/lib/app-state";
import { api } from "@/shared/lib/api";
import { waLink } from "@/shared/lib/format";
import { type Order } from "@/shared/lib/mock";
import { downloadOrderPdf } from "@/shared/lib/order-whatsapp";
import { buildOrderWhatsAppMessage } from "@/shared/lib/order-whatsapp-message";
import { formatOrderMoney } from "@/shared/lib/format";
import { invoiceShareUrl } from "@/shared/lib/invoice-link";
import { persistPlacedOrder } from "@/app/contexts/persistence";
import { STORE } from "@/shared/lib/store-config";

/** Shows the WhatsApp invoice message and a manual invoice download. Nothing downloads on its own. */
export function OrderWhatsAppHandoff({ order }: { order: Order }) {
  const app = useApp();
  const { t } = app;
  const [pdfBusy, setPdfBusy] = useState(false);
  const [current, setCurrent] = useState(order);
  const invoiceUrl = invoiceShareUrl(current);
  const message = buildOrderWhatsAppMessage(
    current,
    (usd) => formatOrderMoney(usd, current.paymentCurrency, current.paymentRate),
    invoiceUrl,
  );

  useEffect(() => {
    setCurrent(order);
  }, [order]);

  useEffect(() => {
    if (current.invoicePdfReady || (app.role !== "customer" && !app.marketerSignedIn)) return;
    let cancelled = false;
    void api
      .myOrder(current.no)
      .then((next) => {
        if (cancelled) return;
        persistPlacedOrder(next);
        setCurrent(next);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [app.role, app.marketerSignedIn, current.invoicePdfReady, current.no]);
  const whatsapp = app.settings.whatsapp || STORE.whatsapp;

  return (
    <OrderWhatsAppHandoffView
      title={t("handoff.title")}
      body={t("handoff.body")}
      orderNo={current.no}
      status="sent"
      statusLabel={t("handoff.sent")}
      pdfBusy={pdfBusy}
      pdfLabel={pdfBusy ? t("invoice.buildingPdf") : t("handoff.downloadPdf")}
      whatsappHref={waLink(message, whatsapp)}
      whatsappLabel={t("handoff.openWhatsapp")}
      retryLabel={t("handoff.retry")}
      invoiceUrl={invoiceUrl}
      invoiceLinkLabel={t("handoff.invoiceLink")}
      onDownloadPdf={() => {
        setPdfBusy(true);
        void downloadOrderPdf(current, {
          products: app.products,
          storeName: app.settings.storeName,
          logoUrl: app.settings.logo,
          footerText: app.settings.invoiceFooter,
          dir: app.isRtl ? "rtl" : "ltr",
          t,
          money: (usd: number) =>
            formatOrderMoney(usd, current.paymentCurrency, current.paymentRate),
          date: (iso: string, withTime?: boolean) => app.date(iso, withTime),
        })
          .catch(() => toast.error(t("common.error")))
          .finally(() => setPdfBusy(false));
      }}
      onRetry={() => {
        const url = waLink(message, whatsapp);
        const opened = window.open(url, "_blank");
        if (!opened) window.location.href = url;
      }}
    />
  );
}
