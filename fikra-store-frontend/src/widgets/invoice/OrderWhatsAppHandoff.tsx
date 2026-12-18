import { AlertTriangle, Check, FileDown, Loader2, MessageCircle, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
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

  /** When the automatic send fails, open the admin WhatsApp and download the PDF automatically. */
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

  const statusTone =
    status === "sent"
      ? "bg-success-soft text-success"
      : status === "notConfigured" || status === "failed"
        ? "bg-warning-soft text-warning"
        : "bg-surface-muted text-muted-foreground";

  return (
    <section className="mt-4 grid gap-3 rounded-3xl border bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-black">{t("handoff.title")}</h2>
          <p className="mt-1 max-w-xl text-xs text-muted-foreground">{t("handoff.body")}</p>
        </div>
        <span className="ltr-iso rounded-full bg-muted px-2.5 py-1 text-xs font-bold">
          {order.no}
        </span>
      </div>

      <div
        role="status"
        aria-live="polite"
        className={`flex items-start gap-2 rounded-2xl px-3 py-2.5 text-xs font-bold ${statusTone}`}
      >
        {status === "sent" ? (
          <Check className="mt-0.5 size-4 shrink-0" aria-hidden />
        ) : status === "notConfigured" || status === "failed" ? (
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
        ) : (
          <Loader2 className="mt-0.5 size-4 shrink-0 animate-spin" aria-hidden />
        )}
        <span>
          {status === "sent"
            ? t("handoff.sent")
            : status === "notConfigured"
              ? t("handoff.notConfigured")
              : status === "failed"
                ? t("handoff.failed")
                : t("handoff.sending")}
        </span>
      </div>

      <div className="grid gap-2 sm:grid-cols-3">
        <button
          type="button"
          disabled={pdfBusy}
          onClick={() => {
            setPdfBusy(true);
            void downloadOrderPdf(order, context())
              .catch(() => toast.error(t("common.error")))
              .finally(() => setPdfBusy(false));
          }}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border bg-surface px-4 text-sm font-bold hover:bg-muted disabled:opacity-60"
        >
          <FileDown className="size-4" aria-hidden />
          {pdfBusy ? t("invoice.buildingPdf") : t("handoff.downloadPdf")}
        </button>
        <a
          href={waLink(message, whatsapp)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-success px-4 text-sm font-extrabold text-on-success"
        >
          <MessageCircle className="size-4" aria-hidden />
          {t("handoff.openWhatsapp")}
        </a>
        {(status === "failed" || status === "notConfigured" || status === "sent") && (
          <button
            type="button"
            onClick={() => void send()}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border bg-surface px-4 text-sm font-bold hover:bg-muted"
          >
            <RefreshCw className="size-4" aria-hidden />
            {t("handoff.retry")}
          </button>
        )}
      </div>
    </section>
  );
}
