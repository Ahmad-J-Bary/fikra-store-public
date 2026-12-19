import { AlertTriangle, Check, FileDown, Loader2, MessageCircle, RefreshCw } from "lucide-react";

export function OrderWhatsAppHandoff({
  title,
  body,
  orderNo,
  status,
  statusLabel,
  pdfBusy,
  pdfLabel,
  whatsappHref,
  whatsappLabel,
  retryLabel,
  invoiceUrl,
  invoiceLinkLabel,
  onDownloadPdf,
  onRetry,
}: {
  title: string;
  body: string;
  orderNo: string;
  status: "idle" | "sending" | "sent" | "notConfigured" | "failed";
  statusLabel: string;
  pdfBusy: boolean;
  pdfLabel: string;
  whatsappHref: string;
  whatsappLabel: string;
  retryLabel: string;
  invoiceUrl?: string;
  invoiceLinkLabel?: string;
  onDownloadPdf: () => void;
  onRetry: () => void;
}) {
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
          <h2 className="text-base font-black">{title}</h2>
          <p className="mt-1 max-w-xl text-xs text-muted-foreground">{body}</p>
        </div>
        <span className="ltr-iso rounded-full bg-muted px-2.5 py-1 text-xs font-bold">
          {orderNo}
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
        <span>{statusLabel}</span>
      </div>

      {invoiceUrl ? (
        <p className="break-all rounded-2xl bg-surface-muted px-3 py-2 text-xs">
          <span className="font-bold">{invoiceLinkLabel}: </span>
          <a
            href={invoiceUrl}
            className="ltr-iso text-primary underline"
            target="_blank"
            rel="noreferrer"
          >
            {invoiceUrl}
          </a>
        </p>
      ) : null}

      <div className="grid gap-2 sm:grid-cols-3">
        <button
          type="button"
          disabled={pdfBusy}
          onClick={onDownloadPdf}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border bg-surface px-4 text-sm font-bold hover:bg-muted disabled:opacity-60"
        >
          <FileDown className="size-4" aria-hidden />
          {pdfLabel}
        </button>
        <a
          href={whatsappHref}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-success px-4 text-sm font-extrabold text-on-success"
        >
          <MessageCircle className="size-4" aria-hidden />
          {whatsappLabel}
        </a>
        {(status === "failed" || status === "notConfigured" || status === "sent") && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border bg-surface px-4 text-sm font-bold hover:bg-muted"
          >
            <RefreshCw className="size-4" aria-hidden />
            {retryLabel}
          </button>
        )}
      </div>
    </section>
  );
}
