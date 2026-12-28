import type { ReactNode } from "react";
import { ArrowRight, FileDown, Printer } from "lucide-react";

export type InvoiceLineView = {
  id: string;
  name: string;
  colorName?: string;
  colorHex?: string;
  discountPct: number;
  barcode?: string;
  qty: number;
  unit: string;
  lineTotal: string;
};

export function InvoiceSheet({
  backTo,
  backLabel,
  statusLabel,
  pdfBusy,
  pdfLabel,
  printLabel,
  onDownloadPdf,
  onPrint,
  brand,
  storeName,
  legalName,
  address,
  phone,
  title,
  invoiceNo,
  issuedAtLabel,
  issuedAt,
  orderNoLabel,
  orderNo,
  billToLabel,
  customerName,
  customerPhone,
  city,
  customerAddress,
  currencyLabel,
  currencyValue,
  rateLabel,
  lines,
  showBarcode,
  itemLabel,
  barcodeLabel,
  qtyLabel,
  unitLabel,
  lineTotalLabel,
  coupon,
  shipping,
  grandTotalLabel,
  grandTotal,
  footer,
  footerNote,
}: {
  backTo?: string;
  backLabel: string;
  statusLabel: string;
  pdfBusy: boolean;
  pdfLabel: string;
  printLabel: string;
  onDownloadPdf: () => void;
  onPrint: () => void;
  brand: ReactNode;
  storeName: string;
  legalName: string;
  address: string;
  phone: string;
  title: string;
  invoiceNo: string;
  issuedAtLabel: string;
  issuedAt: string;
  orderNoLabel: string;
  orderNo: string;
  billToLabel: string;
  customerName: string;
  customerPhone: string;
  city: string;
  customerAddress: string;
  currencyLabel: string;
  currencyValue: string;
  rateLabel?: string;
  lines: InvoiceLineView[];
  showBarcode: boolean;
  itemLabel: string;
  barcodeLabel: string;
  qtyLabel: string;
  unitLabel: string;
  lineTotalLabel: string;
  coupon?: { subtotalLabel: string; subtotal: string; discountLabel: string; discount: string };
  shipping?: { label: string; amount: string };
  grandTotalLabel: string;
  grandTotal: string;
  footer: string;
  footerNote: string;
}) {
  return (
    <div className="grid gap-4">
      <div data-chrome className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {backTo && (
            <a
              href={backTo}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border bg-surface px-3 text-sm font-bold hover:bg-muted"
            >
              <ArrowRight className="size-4 rtl:rotate-180" aria-hidden />
              {backLabel}
            </a>
          )}
          <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-bold text-muted-foreground">
            {statusLabel}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={pdfBusy}
            onClick={onDownloadPdf}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl border bg-surface px-4 text-sm font-bold hover:bg-muted disabled:opacity-60"
          >
            <FileDown className="size-4" aria-hidden />
            {pdfLabel}
          </button>
          <button
            type="button"
            onClick={onPrint}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground"
          >
            <Printer className="size-4" aria-hidden />
            {printLabel}
          </button>
        </div>
      </div>

      <article className="print-sheet rounded-lg">
        <header
          className="flex flex-wrap items-start justify-between gap-6 border-b pb-4"
          style={{ borderColor: "#e5e7eb" }}
        >
          <div className="flex items-start gap-3">
            {brand}
            <div>
              <p className="text-lg font-black">{storeName}</p>
              <p className="text-xs text-gray-600">{legalName}</p>
              <p className="text-xs text-gray-600">{address}</p>
              <p className="ltr-iso text-xs text-gray-600">{phone}</p>
            </div>
          </div>
          <div className="text-end">
            <p className="text-2xl font-black uppercase tracking-wide">{title}</p>
            <p className="ltr-iso mt-1 text-sm font-bold">{invoiceNo}</p>
            <p className="text-xs text-gray-600">
              {issuedAtLabel}: <span className="ltr-iso">{issuedAt}</span>
            </p>
            <p className="text-xs text-gray-600">
              {orderNoLabel}: <span className="ltr-iso">{orderNo}</span>
            </p>
          </div>
        </header>

        <section className="grid gap-4 py-4 sm:grid-cols-2">
          <div>
            <p className="text-[11px] font-black uppercase text-gray-500">{billToLabel}</p>
            <p className="text-sm font-bold">{customerName}</p>
            <p className="ltr-iso text-xs text-gray-600">{customerPhone}</p>
            <p className="text-xs text-gray-600">{city}</p>
            <p className="text-xs text-gray-600">{customerAddress}</p>
          </div>
          <div className="sm:text-end">
            <p className="text-[11px] font-black uppercase text-gray-500">{currencyLabel}</p>
            <p className="text-sm font-bold">{currencyValue}</p>
            {rateLabel ? <p className="text-xs text-gray-600">{rateLabel}</p> : null}
          </div>
        </section>

        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-gray-50 text-start">
              <th className="border px-2 py-2 text-start font-bold">{itemLabel}</th>
              {showBarcode && (
                <th className="border px-2 py-2 text-center font-bold">{barcodeLabel}</th>
              )}
              <th className="border px-2 py-2 text-center font-bold">{qtyLabel}</th>
              <th className="border px-2 py-2 text-end font-bold">{unitLabel}</th>
              <th className="border px-2 py-2 text-end font-bold">{lineTotalLabel}</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((line) => (
              <tr key={line.id} className="print-avoid-break">
                <td className="border px-2 py-2">
                  {line.colorHex ? (
                    <span
                      className="me-1.5 inline-block size-2.5 rounded-full border border-black/15 align-middle"
                      style={{ background: line.colorHex }}
                      title={line.colorName}
                      aria-label={line.colorName}
                    />
                  ) : null}
                  {line.name}
                  {line.discountPct > 0 && (
                    <span className="ms-2 rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-bold text-gray-600">
                      -{line.discountPct}%
                    </span>
                  )}
                </td>
                {showBarcode && (
                  <td className="ltr-iso border px-2 py-2 text-center text-xs">
                    {line.barcode ?? "—"}
                  </td>
                )}
                <td className="ltr-iso border px-2 py-2 text-center">{line.qty}</td>
                <td className="ltr-iso border px-2 py-2 text-end">{line.unit}</td>
                <td className="ltr-iso border px-2 py-2 text-end font-bold">{line.lineTotal}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-4 flex justify-end">
          <div className="w-full max-w-xs rounded-lg border p-3">
            {coupon ? (
              <div className="mb-2 grid gap-1 border-b pb-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span>{coupon.subtotalLabel}</span>
                  <span className="ltr-iso">{coupon.subtotal}</span>
                </div>
                <div className="flex items-center justify-between gap-2 font-bold text-success">
                  <span>{coupon.discountLabel}</span>
                  <span className="ltr-iso">−{coupon.discount}</span>
                </div>
              </div>
            ) : null}
            {shipping ? (
              <div className="mb-2 flex items-center justify-between gap-2 text-xs">
                <span>{shipping.label}</span>
                <span className="ltr-iso">{shipping.amount}</span>
              </div>
            ) : null}
            <div className="flex items-center justify-between text-sm">
              <span>{grandTotalLabel}</span>
              <span className="ltr-iso text-lg font-black">{grandTotal}</span>
            </div>
          </div>
        </div>

        <footer
          className="mt-6 border-t pt-3 text-xs text-gray-600"
          style={{ borderColor: "#e5e7eb" }}
        >
          <p>{footer}</p>
          <p className="mt-1">{footerNote}</p>
        </footer>
      </article>
    </div>
  );
}
