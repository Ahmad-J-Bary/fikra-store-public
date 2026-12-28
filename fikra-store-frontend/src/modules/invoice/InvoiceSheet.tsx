import { useState } from "react";
import { toast } from "sonner";
import { InvoiceSheet as InvoiceSheetView } from "@fikra/ui";
import { useApp } from "@/shared/lib/app-state";
import { downloadOrderPdf } from "@/shared/lib/order-whatsapp";
import { formatAmount, formatOrderMoney } from "@/shared/lib/format";
import {
  orderDiscountUsd,
  orderGrandUsd,
  orderPersonalDiscount,
  orderShippingUsd,
  orderTotalUsd,
  type Order,
} from "@/shared/lib/mock";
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
  const money = (usd: number) =>
    formatOrderMoney(usd, currency, invoice?.rate ?? order.paymentRate);

  return (
    <InvoiceSheetView
      {...(backTo ? { backTo } : {})}
      backLabel={t("invoice.backToOrder")}
      statusLabel={invoice ? t("invoice.locked") : t("invoice.notIssued")}
      pdfBusy={pdfBusy}
      pdfLabel={pdfBusy ? t("invoice.buildingPdf") : t("invoice.downloadPdf")}
      printLabel={t("invoice.printSave")}
      onDownloadPdf={() => {
        setPdfBusy(true);
        void downloadOrderPdf(order, {
          products: app.products,
          storeName: app.settings.storeName,
          logoUrl: app.settings.logo,
          footerText: app.settings.invoiceFooter,
          dir: app.isRtl ? "rtl" : "ltr",
          t,
          money: (usd: number) =>
            formatOrderMoney(usd, currency, invoice?.rate ?? order.paymentRate),
          date: (iso: string, withTime?: boolean) => app.date(iso, withTime),
        })
          .catch(() => toast.error(t("common.error")))
          .finally(() => setPdfBusy(false));
      }}
      onPrint={() => {
        setPdfBusy(true);
        void downloadOrderPdf(order, {
          products: app.products,
          storeName: app.settings.storeName,
          logoUrl: app.settings.logo,
          footerText: app.settings.invoiceFooter,
          dir: app.isRtl ? "rtl" : "ltr",
          t,
          money: (usd: number) =>
            formatOrderMoney(usd, currency, invoice?.rate ?? order.paymentRate),
          date: (iso: string, withTime?: boolean) => app.date(iso, withTime),
        })
          .catch(() => toast.error(t("common.error")))
          .finally(() => setPdfBusy(false));
      }}
      brand={<BrandMark className="size-12" onLight />}
      storeName={app.settings.storeName}
      legalName={app.settings.legalName}
      address={app.settings.address}
      phone={app.settings.phone}
      title={t("invoice.title")}
      invoiceNo={invoice?.no ?? "—"}
      issuedAtLabel={t("invoice.issuedAt")}
      issuedAt={invoice ? app.date(invoice.issuedAt) : "—"}
      orderNoLabel={t("invoice.orderNo")}
      orderNo={order.no}
      billToLabel={t("invoice.billTo")}
      customerName={order.customerName}
      customerPhone={order.customerPhone}
      city={order.city}
      customerAddress={order.address}
      currencyLabel={t("invoice.invoiceCurrency")}
      currencyValue={currency === "SYP" ? t("settings.newSypNote") : currency}
      {...(invoice && invoice.rate !== 1
        ? {
            rateLabel: `${t("invoice.rateSnapshot")}: 1 USD = ${formatAmount(invoice.rate, "SYP")}`,
          }
        : {})}
      lines={order.lines.map((line) => ({
        id: line.productId,
        name: line.name.ar,
        ...(line.colorName ? { colorName: line.colorName } : {}),
        ...(line.colorHex ? { colorHex: line.colorHex } : {}),
        discountPct: line.discountPct,
        ...(showBarcode ? { barcode: app.productById(line.productId)?.barcode ?? "—" } : {}),
        qty: line.qty,
        unit: money(line.unitUsd),
        lineTotal: money(line.unitUsd * line.qty),
      }))}
      showBarcode={showBarcode}
      itemLabel={t("invoice.item")}
      barcodeLabel={t("invoice.barcode")}
      qtyLabel={t("invoice.qty")}
      unitLabel={t("invoice.unit")}
      lineTotalLabel={t("invoice.lineTotal")}
      {...(orderDiscountUsd(order) > 0
        ? {
            coupon: {
              subtotalLabel: t("cart.subtotal"),
              subtotal: money(orderTotalUsd(order)),
              discountLabel: orderPersonalDiscount(order)
                ? t("coupon.personalLine", { pct: order.personalDiscountPct ?? 0 })
                : t("coupon.discountLine", { code: order.couponCode ?? "" }),
              discount: money(orderDiscountUsd(order)),
            },
          }
        : {})}
      {...(orderShippingUsd(order) > 0
        ? {
            shipping: { label: t("cart.shippingRow"), amount: money(orderShippingUsd(order)) },
          }
        : {})}
      grandTotalLabel={t("invoice.grandTotal")}
      grandTotal={money(total)}
      footer={app.settings.invoiceFooter}
      footerNote={t("store.footerNote")}
    />
  );
}
