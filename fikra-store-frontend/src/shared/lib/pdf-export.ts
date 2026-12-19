/**
 * Builds a real PDF file in the browser from a styled table or an order invoice,
 * so the export never goes through the browser print dialog.
 */

export { exportTablePdf } from "./pdf/table";
export type { PdfCell, PdfTableInput } from "./pdf/table";
export { exportOrderPdf, orderPdfBase64 } from "./pdf/order";
export type { OrderPdfInput } from "./pdf/order";
export {
  downloadPurchaseInvoicePdf,
  purchaseInvoicePdf,
  purchaseInvoicePdfBase64,
} from "./pdf/purchase";
