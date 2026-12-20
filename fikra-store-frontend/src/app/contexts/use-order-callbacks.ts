import { useCallback } from "react";
import type { Currency, Invoice, OrderStatus, PaymentStatus } from "@/shared/lib/mock";
import { api, ApiError, ITEM_UNAVAILABLE } from "@/shared/lib/api";
import { phoneDigits } from "@/shared/lib/phone";
import { persistPlacedOrder, uid } from "./persistence";
import type { PersistedState } from "./model";

export function useOrderCallbacks({
  state,
  setState,
  patch,
  reloadCatalog,
}: {
  state: PersistedState;
  setState: React.Dispatch<React.SetStateAction<PersistedState>>;
  patch: (next: Partial<PersistedState>) => void;
  reloadCatalog: () => Promise<void>;
}) {
  const applyCoupon = useCallback(
    async (raw: string) => {
      const code = raw.trim().toUpperCase();
      if (!code) throw new Error("Empty coupon code");
      const info = await api.lookupCoupon(code);
      patch({ coupon: { code: info.code, pct: info.customerDiscountPct } });
    },
    [patch],
  );

  const removeCoupon = useCallback(() => patch({ coupon: null }), [patch]);

  const placeOrder = useCallback(
    async (input: {
      name: string;
      phone: string;
      city: string;
      address: string;
      note: string;
      discountCode?: string | undefined;
      expectedTotal?: number | undefined;
      currency?: Currency | undefined;
    }) => {
      const order = await api
        .createOrder({
          items: state.cart.map((line) => ({ product_id: line.productId, qty: line.qty })),
          name: input.name,
          phone: input.phone,
          city: input.city,
          address: input.address,
          note: input.note,
          discount_code: input.discountCode,
          expected_total: input.expectedTotal,
          payment_currency: input.currency ?? state.checkoutCurrency ?? state.currency,
        })
        .catch((error: unknown) => {
          // The product left the catalog or is hidden from this customer type.
          // Refresh the catalog so the cart keeps only the available lines.
          if (error instanceof ApiError && error.code === ITEM_UNAVAILABLE) {
            void reloadCatalog().catch(() => {});
          }
          throw error;
        });
      const now = new Date().toISOString();
      persistPlacedOrder(order);
      setState((prev) => ({
        ...prev,
        orders: [order, ...prev.orders.filter((o) => o.no !== order.no)],
        cart: [],
        cartNote: "",
        coupon: null,
        customers: prev.customers.some((c) => phoneDigits(c.phone) === phoneDigits(input.phone))
          ? prev.customers
          : [
              {
                id: order.customerId ?? uid("cus"),
                name: input.name,
                phone: input.phone,
                priceTier: prev.priceTiers[phoneDigits(input.phone)] ?? "retail",
                createdAt: now,
                addresses: [
                  { id: uid("addr"), label: "المنزل", city: input.city, address: input.address },
                ],
              },
              ...prev.customers,
            ],
        activity: [
          {
            id: uid("act"),
            at: now,
            actor: input.name,
            action: { ar: "أنشأ طلباً" },
            target: { ar: order.no },
            kind: "order",
          },
          ...prev.activity,
        ],
      }));
      return order;
    },
    [state.cart, state.checkoutCurrency, state.currency, reloadCatalog],
  );

  const updateOrderStatus = useCallback((no: string, status: OrderStatus, note?: string) => {
    void api.setOrderStatus(no, status).catch(() => {
      /* the local change stays visible; the server keeps the old status */
    });
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => (o.no === no ? { ...o, status } : o)),
      activity: [
        {
          id: uid("act"),
          at: now,
          actor: "You",
          action: { ar: "غيّر حالة الطلب" },
          target: { ar: no },
          kind: "order",
        },
        ...prev.activity,
      ],
    }));
  }, []);

  const issueInvoice = useCallback(
    (no: string, currency: Currency, rate: number) => {
      const now = new Date().toISOString();
      const target = state.orders.find((o) => o.no === no);
      const sequence = state.orders.filter((o) => o.invoice).length + 12;
      const invoice: Invoice = {
        no: `${state.settings.invoicePrefix}-2026-${String(sequence).padStart(4, "0")}`,
        currency,
        rate,
        issuedAt: now,
      };
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((o) =>
          o.no === no
            ? {
                ...o,
                invoice,
                status: o.status === "new" ? "confirmed" : o.status,
              }
            : o,
        ),
        activity: [
          {
            id: uid("act"),
            at: now,
            actor: "You",
            action: { ar: "أصدر فاتورة" },
            target: { ar: target?.no ?? no },
            kind: "invoice",
          },
          ...prev.activity,
        ],
      }));
      return invoice;
    },
    [state.orders, state.settings.invoicePrefix],
  );

  return { applyCoupon, removeCoupon, placeOrder, updateOrderStatus, issueInvoice };
}
