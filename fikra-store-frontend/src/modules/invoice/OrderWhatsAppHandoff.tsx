import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { OrderWhatsAppHandoff as OrderWhatsAppHandoffView } from "@fikra/ui";
import { useApp } from "@/shared/lib/app-state";
import { waLink } from "@/shared/lib/format";
import { orderGrandUsd, type Order } from "@/shared/lib/mock";
import {
  downloadOrderPdf,
  sendOrderPdfToWhatsApp,
  type OrderPdfContext,
} from "@/shared/lib/order-whatsapp";
import { STORE } from "@/shared/lib/store-config";

type HandoffStatus = "idle" | "sending" | "sent" | "notConfigured" | "failed";

const inFlight = new Set<string>();
const statusKey = (no: string) => `fikra-order-wa-pdf:${no}`;
const fallbackKey = (no: string) => `fikra-order-wa-fallback:${no}`;

function readStatus(no: string): string | null {
  try {
    return window.sessionStorage.getItem(statusKey(no));
  } catch {
    return null;
  }
}

function writeStatus(no: string, value: string) {
  try {
    window.sessionStorage.setItem(statusKey(no), value);
  } catch {
    /* storage may be blocked */
  }
}

function readFallback(no: string): boolean {
  try {
    return window.sessionStorage.getItem(fallbackKey(no)) === "1";
  } catch {
    return false;
  }
}

function writeFallback(no: string) {
  try {
    window.sessionStorage.setItem(fallbackKey(no), "1");
  } catch {
    /* storage may be blocked */
  }
}

/** Sends the order message and PDF to the store owner on WhatsApp, once per order and session. */
export function OrderWhatsAppHandoff({ order }: { order: Order }) {
  const app = useApp();
  const { t } = app;
  const { money, date } = app;
  const [status, setStatus] = useState<HandoffStatus>("idle");
  const [pdfBusy, setPdfBusy] = useState(false);
  const started = useRef(false);

  const context = useCallback(
    (): OrderPdfContext => ({
      products: app.products,
      storeName: app.settings.storeName,
      logoUrl: app.settings.logo,
      footerText: app.settings.invoiceFooter,
      dir: app.isRtl ? "rtl" : "ltr",
      t,
      money: (usd: number) => money(usd, "USD"),
      date: (iso: string, withTime?: boolean) => date(iso, withTime),
    }),
    [app.products, app.settings, app.isRtl, money, date, t],
  );

  const whatsapp = app.settings.whatsapp || STORE.whatsapp;
  const message = t("handoff.whatsappMessage", {
    no: order.no,
    name: order.customerName,
    total: app.money(orderGrandUsd(order), "USD"),
  });

  const fallback = useCallback(async () => {
    if (readFallback(order.no)) return;
    writeFallback(order.no);
    try {
      await downloadOrderPdf(order, context());
    } catch {
      /* the download button stays available */
    }
    const url = waLink(message, whatsapp);
    const opened = window.open(url, "_blank");
    if (!opened) window.location.href = url;
  }, [order, context, message, whatsapp]);

  const send = useCallback(async () => {
    if (inFlight.has(order.no)) return;
    inFlight.add(order.no);
    setStatus("sending");
    try {
      const result = await sendOrderPdfToWhatsApp(order, context(), message);
      if (result.sent) {
        writeStatus(order.no, "sent");
        setStatus("sent");
      } else if (!result.configured) {
        writeStatus(order.no, "notConfigured");
        setStatus("notConfigured");
        await fallback();
      } else {
        setStatus("failed");
        await fallback();
      }
    } catch {
      setStatus("failed");
      await fallback();
    } finally {
      inFlight.delete(order.no);
    }
  }, [order, context, message, fallback]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const saved = readStatus(order.no);
    if (saved === "sent") {
      setStatus("sent");
      return;
    }
    if (saved === "notConfigured") {
      setStatus("notConfigured");
      void fallback();
      return;
    }
    void send();
  }, [order.no, send, fallback]);

  const statusLabel =
    status === "sent"
      ? t("handoff.sent")
      : status === "notConfigured"
        ? t("handoff.notConfigured")
        : status === "failed"
          ? t("handoff.failed")
          : t("handoff.sending");

  return (
    <OrderWhatsAppHandoffView
      title={t("handoff.title")}
      body={t("handoff.body")}
      orderNo={order.no}
      status={status}
      statusLabel={statusLabel}
      pdfBusy={pdfBusy}
      pdfLabel={pdfBusy ? t("invoice.buildingPdf") : t("handoff.downloadPdf")}
      whatsappHref={waLink(message, whatsapp)}
      whatsappLabel={t("handoff.openWhatsapp")}
      retryLabel={t("handoff.retry")}
      onDownloadPdf={() => {
        setPdfBusy(true);
        void downloadOrderPdf(order, context())
          .catch(() => toast.error(t("common.error")))
          .finally(() => setPdfBusy(false));
      }}
      onRetry={() => void send()}
    />
  );
}
