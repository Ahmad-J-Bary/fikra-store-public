import type { PurchaseInvoiceModel } from "./purchase-invoice-model";

/** Purchase invoice laid out like the cart preview: header, customer, lines, totals, footer. */
export function PurchaseInvoice({
  model,
  compact = false,
}: {
  model: PurchaseInvoiceModel;
  compact?: boolean;
}) {
  const showBarcode = Boolean(model.showBarcode);
  return (
    <article
      className={
        compact
          ? `purchase-invoice purchase-invoice-compact${showBarcode ? " purchase-invoice-has-barcode" : ""}`
          : `purchase-invoice${showBarcode ? " purchase-invoice-has-barcode" : ""}`
      }
      data-purchase-invoice
      data-order-no={model.orderNo}
      dir="rtl"
    >
      <header className="purchase-invoice-header">
        <div className="purchase-invoice-brand">
          <img
            src={model.logoUrl}
            alt=""
            className="purchase-invoice-logo"
            crossOrigin="anonymous"
          />
          <h2>{model.storeName}</h2>
        </div>
        <div className="purchase-invoice-meta">
          <h3>فاتورة شراء</h3>
          <p>
            رقم الفاتورة: <span className="ltr-iso">{model.invoiceNo}</span>
          </p>
        </div>
      </header>

      <section className="purchase-invoice-customer">
        <h4>بيانات العميل</h4>
        <p>
          <strong>الاسم:</strong> {model.customerName}
        </p>
        <p>
          <strong>الهاتف:</strong> <span className="ltr-iso">{model.customerPhone}</span>
        </p>
        <p>
          <strong>العنوان:</strong> {model.address}
        </p>
      </section>

      <table className="purchase-invoice-table">
        <thead>
          <tr>
            <th>#</th>
            <th>اسم المنتج</th>
            {showBarcode ? <th>الباركود</th> : null}
            <th>الكمية</th>
            <th>
              {compact ? (
                <>
                  سعر
                  <br />
                  الوحدة
                </>
              ) : (
                "سعر الوحدة"
              )}
            </th>
            <th>الإجمالي</th>
          </tr>
        </thead>
        <tbody>
          {model.lines.map((line) => (
            <tr key={line.id} data-order-row>
              <td>
                {line.image ? (
                  <img
                    src={line.image}
                    alt=""
                    width={compact ? 36 : 48}
                    height={compact ? 36 : 48}
                    className="purchase-invoice-product"
                    crossOrigin="anonymous"
                  />
                ) : null}
              </td>
              <td className="purchase-invoice-name">
                <span className="purchase-invoice-name-row">
                  {line.colorHex ? (
                    <span
                      className="purchase-invoice-color"
                      style={{ background: line.colorHex }}
                      title={line.colorName}
                      aria-label={line.colorName}
                    />
                  ) : null}
                  <span>{line.name}</span>
                </span>
                {line.discountPct && line.discountPct > 0 ? (
                  <span className="purchase-invoice-discount"> −{line.discountPct}%</span>
                ) : null}
              </td>
              {showBarcode ? (
                <td className="ltr-iso purchase-invoice-barcode">{line.barcode ?? "—"}</td>
              ) : null}
              <td className="ltr-iso">{line.qty}</td>
              <td className="ltr-iso">{line.unit}</td>
              <td className="ltr-iso">{line.lineTotal}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="purchase-invoice-summary">
        <div className="purchase-invoice-row">
          <span>المجموع الفرعي:</span>
          <span className="ltr-iso">{model.subtotal}</span>
        </div>
        {model.discount ? (
          <div className="purchase-invoice-row">
            <span>{model.discountLabel ?? "خصم الكوبون:"}</span>
            <span className="ltr-iso">−{model.discount}</span>
          </div>
        ) : null}
        {model.shipping ? (
          <div className="purchase-invoice-row">
            <span>رسوم التوصيل:</span>
            <span className="ltr-iso">{model.shipping}</span>
          </div>
        ) : null}
        <div className="purchase-invoice-row purchase-invoice-total">
          <strong>الإجمالي الكلي:</strong>
          <strong className="ltr-iso">{model.grandTotal}</strong>
        </div>
      </div>

      <footer className="purchase-invoice-footer">
        <div>طريقة الدفع: {model.paymentMethod}</div>
        {model.currencyLabel ? <div>عملة الفاتورة: {model.currencyLabel}</div> : null}
        {model.rateLabel ? <div>{model.rateLabel}</div> : null}
        <div>تاريخ الإصدار: {model.issuedAt}</div>
      </footer>
    </article>
  );
}
