import type { Order, OrderStatus, PaymentStatus } from "@fikra/types";
import type { ApiOrder } from "./api-shared/types.ts";
import { toOrder } from "./api-shared/transform.ts";
import { request } from "@fikra/api-client";

export const ordersApi = {
  myOrders: async (): Promise<Order[]> => (await request<ApiOrder[]>("/orders")).map(toOrder),
  myOrder: async (no: string): Promise<Order> =>
    toOrder(await request<ApiOrder>(`/orders/${encodeURIComponent(no)}`)),
  publicInvoice: async (id: string): Promise<Order> =>
    toOrder(await request<ApiOrder>(`/invoices/${encodeURIComponent(id)}`)),
  adminOrders: async (): Promise<Order[]> =>
    (await request<ApiOrder[]>("/admin/orders")).map(toOrder),

  /** Stores the invoice PDF and returns the order with its public file token. */
  uploadInvoicePdf: async (no: string, pdfBase64: string): Promise<Order> =>
    toOrder(
      await request<ApiOrder>(`/orders/${encodeURIComponent(no)}/invoice-pdf`, {
        method: "POST",
        body: JSON.stringify({ pdf_base64: pdfBase64 }),
      }),
    ),

  /** Sends the order PDF file to the store owner on WhatsApp. */
  sendOrderWhatsAppPdf: (
    no: string,
    input: { fileName: string; pdfBase64: string; message?: string },
  ): Promise<{ sent: boolean; configured: boolean; error?: string }> =>
    request<{ sent: boolean; configured: boolean; error?: string }>(
      `/orders/${encodeURIComponent(no)}/whatsapp`,
      {
        method: "POST",
        body: JSON.stringify({
          pdf_base64: input.pdfBase64,
          file_name: input.fileName,
          message: input.message,
        }),
      },
    ),
  setOrderStatus: async (no: string, status: OrderStatus): Promise<Order> =>
    toOrder(
      await request<ApiOrder>(`/admin/orders/${encodeURIComponent(no)}/status`, {
        method: "POST",
        body: JSON.stringify({ status }),
      }),
    ),
  setOrderPayment: async (no: string, paymentStatus: PaymentStatus): Promise<Order> =>
    toOrder(
      await request<ApiOrder>(`/admin/orders/${encodeURIComponent(no)}/payment`, {
        method: "POST",
        body: JSON.stringify({ paymentStatus }),
      }),
    ),
};
