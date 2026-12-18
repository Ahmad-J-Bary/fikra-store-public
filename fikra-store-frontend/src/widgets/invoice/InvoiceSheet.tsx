import { ArrowRight, FileDown, Printer } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useApp } from "@/shared/lib/app-state";
import { downloadOrderPdf } from "@/shared/lib/order-whatsapp";
import { STORE, USD_TO_SYP } from "@/shared/lib/store-config";
import { formatAmount, convert } from "@/shared/lib/format";
import { orderGrandUsd, orderTotalUsd, type Order } from "@/shared/lib/mock";
import { BrandMark } from "@/modules/storefront/components/Chrome";

export function InvoiceSheet({
  order,
  backTo,
  showBarcode = false,
}: {
  order: Order;
  backTo?: string;
  showBarcode?: boolean;
}) {
  const app = useApp();
  const { t } = app;
  const [pdfBusy, setPdfBusy] = useState(false);
  const invoice = order.invoice;
  const currency = invoice?.currency ?? order.paymentCurrency;
  const total = orderGrandUsd(order);
  const invoiceTotal = currency === "SYP" ? total * (invoice?.rate ?? USD_TO_SYP) : total;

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
              {t("invoice.backToOrder")}
            </a>
          )}
          <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-bold text-muted-foreground">
            {invoice ? t("invoice.locked") : t("invoice.notIssued")}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={pdfBusy}
            onClick={() => {
              setPdfBusy(true);
              void downloadOrderPdf(order, {
                products: app.products,
                storeName: app.settings.storeName,
                logoUrl: app.settings.logo,
                footerText: app.settings.invoiceFooter,
                dir: app.isRtl ? "rtl" : "ltr",
                t,
                money: (usd: number) => app.money(usd, "USD"),
                date: (iso: string, withTime?: boolean) => app.date(iso, withTime),
              })
                .catch(() => toast.error(t("common.error")))
                .finally(() => setPdfBusy(false));
            }}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl border bg-surface px-4 text-sm font-bold hover:bg-muted disabled:opacity-60"
          >
            <FileDown className="size-4" aria-hidden />
            {pdfBusy ? t("invoice.buildingPdf") : t("invoice.downloadPdf")}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground"
          >
            <Printer className="size-4" aria-hidden />
            {t("invoice.printSave")}
          </button>
        </div>
      </div>

      <article className="print-sheet rounded-lg">
        <header
          className="flex flex-wrap items-start justify-between gap-6 border-b pb-4"
          style={{ borderColor: "#e5e7eb" }}
        >
          <div className="flex items-start gap-3">
            <BrandMark className="size-12" onLight />
            <div>
              <p className="text-lg font-black">{app.settings.storeName}</p>
              <p className="text-xs text-gray-600">{app.settings.legalName}</p>
              <p className="text-xs text-gray-600">{app.settings.address}</p>
              <p className="ltr-iso text-xs text-gray-600">{app.settings.phone}</p>
            </div>
          </div>
          <div className="text-end">
            <p className="text-2xl font-black uppercase tracking-wide">{t("invoice.title")}</p>
            <p className="ltr-iso mt-1 text-sm font-bold">{invoice?.no ?? "—"}</p>
            <p className="text-xs text-gray-600">
              {t("invoice.issuedAt")}:{" "}
              <span className="ltr-iso">{invoice ? app.date(invoice.issuedAt) : "—"}</span>
            </p>
            <p className="text-xs text-gray-600">
              {t("invoice.orderNo")}: <span className="ltr-iso">{order.no}</span>
            </p>
          </div>
        </header>

        <section className="grid gap-4 py-4 sm:grid-cols-2">
          <div>
            <p className="text-[11px] font-black uppercase text-gray-500">{t("invoice.billTo")}</p>
            <p className="text-sm font-bold">{order.customerName}</p>
            <p className="ltr-iso text-xs text-gray-600">{order.customerPhone}</p>
            <p className="text-xs text-gray-600">{order.city}</p>
            <p className="text-xs text-gray-600">{order.address}</p>
          </div>
          <div className="sm:text-end">
            <p className="text-[11px] font-black uppercase text-gray-500">
              {t("invoice.invoiceCurrency")}
            </p>
            <p className="text-sm font-bold">
              {currency === "SYP" ? t("settings.newSypNote") : currency}
            </p>
            {invoice && invoice.rate !== 1 && (
              <p className="text-xs text-gray-600">
                {t("invoice.rateSnapshot")}:{" "}
                <span className="ltr-iso">1 USD = {formatAmount(invoice.rate, "SYP")}</span>
              </p>
            )}
          </div>
        </section>

        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-gray-50 text-start">
              <th className="border px-2 py-2 text-start font-bold">{t("invoice.item")}</th>
              {showBarcode && (
                <th className="border px-2 py-2 text-center font-bold">{t("invoice.barcode")}</th>
              )}
              <th className="border px-2 py-2 text-center font-bold">{t("invoice.qty")}</th>
              <th className="border px-2 py-2 text-end font-bold">{t("invoice.unit")}</th>
              <th className="border px-2 py-2 text-end font-bold">{t("invoice.lineTotal")}</th>
            </tr>
          </thead>
          <tbody>
            {order.lines.map((line) => (
              <tr key={line.productId} className="print-avoid-break">
                <td className="border px-2 py-2">
                  {line.name.ar}
                  {line.discountPct > 0 && (
                    <span className="ms-2 rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-bold text-gray-600">
                      -{line.discountPct}%
                    </span>
                  )}
                </td>
                {showBarcode && (
                  <td className="ltr-iso border px-2 py-2 text-center text-xs">
                    {app.productById(line.productId)?.barcode ?? "—"}
                  </td>
                )}
                <td className="ltr-iso border px-2 py-2 text-center">{line.qty}</td>
                <td className="ltr-iso border px-2 py-2 text-end">
                  {formatAmount(
                    currency === "SYP" ? convert(line.unitUsd, "SYP") : line.unitUsd,
                    currency,
                  )}
                </td>
                <td className="ltr-iso border px-2 py-2 text-end font-bold">
                  {formatAmount(
                    currency === "SYP"
                      ? convert(line.unitUsd * line.qty, "SYP")
                      : line.unitUsd * line.qty,
                    currency,
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-4 flex justify-end">
          <div className="w-full max-w-xs rounded-lg border p-3">
            {Boolean(order.couponDiscountUsd && order.couponDiscountUsd > 0) && (
              <div className="mb-2 grid gap-1 border-b pb-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span>{t("cart.subtotal")}</span>
                  <span className="ltr-iso">
                    {formatAmount(
                      currency === "SYP"
                        ? convert(orderTotalUsd(order), "SYP")
                        : orderTotalUsd(order),
                      currency,
                    )}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 font-bold text-success">
                  <span>{t("coupon.discountLine", { code: order.couponCode ?? "" })}</span>
                  <span className="ltr-iso">
                    −
                    {formatAmount(
                      currency === "SYP"
                        ? convert(order.couponDiscountUsd ?? 0, "SYP")
                        : (order.couponDiscountUsd ?? 0),
                      currency,
                    )}
                  </span>
                </div>
              </div>
            )}
            <div className="flex items-center justify-between text-sm">
              <span>{t("invoice.grandTotal")}</span>
              <span className="ltr-iso text-lg font-black">
                {formatAmount(invoiceTotal, currency)} {currency === "SYP" ? "SYP" : "USD"}
              </span>
            </div>
          </div>
        </div>

        <footer
          className="mt-6 border-t pt-3 text-xs text-gray-600"
          style={{ borderColor: "#e5e7eb" }}
        >
          <p>{app.settings.invoiceFooter}</p>
          <p className="mt-1">{t("store.footerNote")}</p>
        </footer>
      </article>
    </div>
  );
}
