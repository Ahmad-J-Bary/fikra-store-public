import type { Order, OrderStatus } from "@/shared/lib/mock";
import type { ApiOrder } from "@/modules/api-shared/types";
import { toOrder } from "@/modules/api-shared/transform";
import { request } from "@/shared/lib/http";

export const ordersApi = {
  myOrders: async (): Promise<Order[]> => (await request<ApiOrder[]>("/orders")).map(toOrder),
  adminOrders: async (): Promise<Order[]> =>
    (await request<ApiOrder[]>("/admin/orders")).map(toOrder),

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
};
