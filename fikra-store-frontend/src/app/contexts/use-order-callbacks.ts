import { useCallback } from "react";
import type { Currency, OrderStatus, PriceTier } from "@/shared/lib/mock";
import { blocksDiscountCoupon } from "@/shared/lib/store-session";
import { api, ApiError, ITEM_UNAVAILABLE } from "@/shared/lib/api";
import { phoneDigits } from "@/shared/lib/phone";
import { persistPlacedOrder, uid } from "./persistence";
import type { PersistedState } from "./model";

export function useOrderCallbacks({
  state,
  setState,
  patch,
  reloadCatalog,
  customerTier,
  marketerSignedIn,
}: {
  state: PersistedState;
  setState: React.Dispatch<React.SetStateAction<PersistedState>>;
  patch: (next: Partial<PersistedState>) => void;
  reloadCatalog: () => Promise<void>;
  customerTier: PriceTier;
  marketerSignedIn: boolean;
}) {
  const couponBlocked = blocksDiscountCoupon(customerTier, marketerSignedIn);
  const applyCoupon = useCallback(
    async (raw: string) => {
      if (couponBlocked) throw new Error("Coupon blocked");
      const code = raw.trim().toUpperCase();
      if (!code) throw new Error("Empty coupon code");
      const info = await api.lookupCoupon(code);
      patch({ coupon: { code: info.code, pct: info.customerDiscountPct } });
    },
    [couponBlocked, patch],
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
          items: state.cart.map((line) => ({
            product_id: line.productId,
            qty: line.qty,
            ...(line.colorId ? { color_id: line.colorId } : {}),
          })),
          name: input.name,
          phone: input.phone,
          city: input.city,
          address: input.address,
          note: input.note,
          discount_code: couponBlocked ? undefined : input.discountCode,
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
        addresses: [
          {
            id: prev.addresses[0]?.id ?? uid("addr"),
            label: "التوصيل",
            city: input.city.trim(),
            address: input.address.trim(),
          },
        ],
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
      }));
      return order;
    },
    [state.cart, state.checkoutCurrency, state.currency, reloadCatalog, couponBlocked],
  );

  const updateOrderStatus = useCallback(
    async (no: string, status: OrderStatus, _note?: string) => {
      const order = await api.setOrderStatus(no, status);
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((o) => (o.no === no ? order : o)),
      }));
    },
    [setState],
  );

  return { applyCoupon, removeCoupon, placeOrder, updateOrderStatus };
}
