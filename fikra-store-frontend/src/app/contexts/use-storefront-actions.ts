import type { PriceTier } from "@/shared/lib/mock";
import { authApi } from "@/modules/auth/api";
import { api } from "@/shared/lib/api";
import { DEFAULT_THEME } from "@/shared/lib/app-types";
import { uid } from "./persistence";
import type { AppContextValue } from "./app-context";
import type { PersistedState } from "./model";

export function useStorefrontActions({
  state: _state,
  setState,
  patch,
  refreshProgramSession,
  surface = "store",
}: {
  state: PersistedState;
  setState: React.Dispatch<React.SetStateAction<PersistedState>>;
  patch: (next: Partial<PersistedState>) => void;
  customerTier: PriceTier;
  refreshProgramSession: () => Promise<void>;
  surface?: "store" | "admin";
}): Pick<
  AppContextValue,
  | "setRole"
  | "setCurrency"
  | "setCheckoutCurrency"
  | "setStoreStatus"
  | "setTwoStep"
  | "setTheme"
  | "setThemeColors"
  | "toggleMode"
  | "toggleCustomerMode"
  | "toggleAdminMode"
  | "resetTheme"
  | "saveSettings"
  | "signInCustomer"
  | "applyCustomerProfile"
  | "signOut"
  | "signInAdmin"
  | "addToCart"
  | "setQty"
  | "removeLine"
  | "clearCart"
  | "setCartNote"
  | "toggleFavorite"
  | "setDeliveryAddress"
  | "addAddress"
  | "updateAddress"
  | "removeAddress"
  | "setDefaultAddress"
  | "setPayment"
  | "setInternalNotes"
> {
  void _state;
  return {
    setRole: (role) => setState((prev) => ({ ...prev, role })),
    // Display and cart currency stay in step: picking one changes both everywhere.
    setCurrency: (currency) =>
      setState((prev) => ({
        ...prev,
        currency,
        checkoutCurrency: prev.checkoutCurrency === null ? null : currency,
      })),
    setCheckoutCurrency: (currency) =>
      setState((prev) => ({ ...prev, currency, checkoutCurrency: currency })),
    setStoreStatus: (storeStatus) => patch({ storeStatus }),
    setTwoStep: (twoStep) => patch({ twoStep }),
    setTheme: (themePatch) =>
      setState((prev) => {
        const theme = { ...prev.theme, ...themePatch };
        if (theme.mode === "light") theme.colorsLight = theme.colors;
        else theme.colorsDark = theme.colors;
        return { ...prev, theme };
      }),
    setThemeColors: (colorsPatch) =>
      setState((prev) => ({
        ...prev,
        theme: { ...prev.theme, colors: { ...prev.theme.colors, ...colorsPatch } },
      })),
    toggleCustomerMode: () =>
      setState((prev) => ({
        ...prev,
        customerMode: prev.customerMode === "dark" ? "light" : "dark",
      })),
    toggleAdminMode: () =>
      setState((prev) => ({
        ...prev,
        adminMode: prev.adminMode === "dark" ? "light" : "dark",
      })),
    toggleMode: () =>
      setState((prev) => {
        const admin =
          typeof window !== "undefined" && window.location.pathname.startsWith("/admin");
        if (admin) {
          return { ...prev, adminMode: prev.adminMode === "dark" ? "light" : "dark" };
        }
        return { ...prev, customerMode: prev.customerMode === "dark" ? "light" : "dark" };
      }),
    resetTheme: () => patch({ theme: DEFAULT_THEME }),
    saveSettings: (settingsPatch) =>
      setState((prev) => ({ ...prev, settings: { ...prev.settings, ...settingsPatch } })),
    signInCustomer: ({ name, phone, email }) =>
      setState((prev) => ({
        ...prev,
        role: "customer",
        customer: email ? { name, phone, email } : { name, phone },
        addresses: prev.addresses,
      })),
    applyCustomerProfile: (user) =>
      setState((prev) => {
        if (prev.role !== "customer" || !prev.customer) return prev;
        const currency =
          user.displayCurrency === "SYP"
            ? "SYP"
            : user.displayCurrency === "USD"
              ? "USD"
              : prev.currency;
        return {
          ...prev,
          currency,
          checkoutCurrency:
            prev.checkoutCurrency === null || prev.checkoutCurrency === currency
              ? prev.checkoutCurrency
              : currency,
          customer: {
            ...prev.customer,
            name: user.fullName.trim() || prev.customer.name,
            phone: user.phone || prev.customer.phone,
            ...(user.email ? { email: user.email } : {}),
          },
        };
      }),
    signOut: () => {
      setState((prev) => ({
        ...prev,
        role: "guest",
        customer: null,
        currency: "USD",
        checkoutCurrency: null,
      }));
      void (surface === "admin" ? authApi.adminLogout() : authApi.logout())
        .catch(() => {
          /* offline: clear the local session anyway */
        })
        .finally(() => {
          void refreshProgramSession();
        });
    },
    signInAdmin: () => setState((prev) => ({ ...prev, role: "admin" })),
    addToCart: (productId, qty = 1, colorId = null) =>
      setState((prev) => {
        const key = colorId?.trim() ? colorId : null;
        const add = Number.isFinite(qty) && qty >= 1 ? Math.floor(qty) : 1;
        const matches = (l: { productId: string; colorId?: string | null }) =>
          l.productId === productId && (l.colorId ?? null) === key;
        const existing = prev.cart.find(matches);
        return {
          ...prev,
          cart: existing
            ? prev.cart.map((l) => (matches(l) ? { ...l, qty: Math.max(1, l.qty + add) } : l))
            : [...prev.cart, { productId, colorId: key, qty: add }],
        };
      }),
    setQty: (productId, qty, colorId = null) => {
      const key = colorId?.trim() ? colorId : null;
      const nextQty = Number.isFinite(qty) ? Math.max(1, Math.floor(qty)) : 1;
      setState((prev) => ({
        ...prev,
        cart: prev.cart.map((l) =>
          l.productId === productId && (l.colorId ?? null) === key ? { ...l, qty: nextQty } : l,
        ),
      }));
    },
    removeLine: (productId, colorId = null) => {
      const key = colorId?.trim() ? colorId : null;
      setState((prev) => {
        const cart = prev.cart.filter(
          (l) => !(l.productId === productId && (l.colorId ?? null) === key),
        );
        if (cart.length === prev.cart.length) return prev;
        return { ...prev, cart, coupon: cart.length === 0 ? null : prev.coupon };
      });
    },
    clearCart: () => patch({ cart: [], coupon: null }),
    setCartNote: (cartNote) => patch({ cartNote }),
    toggleFavorite: (productId) =>
      setState((prev) => ({
        ...prev,
        favorites: prev.favorites.includes(productId)
          ? prev.favorites.filter((id) => id !== productId)
          : [...prev.favorites, productId],
      })),
    setDeliveryAddress: ({ city, address }) =>
      setState((prev) => ({
        ...prev,
        addresses: [
          {
            id: prev.addresses[0]?.id ?? uid("addr"),
            label: "التوصيل",
            city: city.trim(),
            address: address.trim(),
          },
        ],
      })),
    addAddress: (address) =>
      setState((prev) => ({
        ...prev,
        addresses: [
          {
            id: prev.addresses[0]?.id ?? uid("addr"),
            label: address.label.trim() || "التوصيل",
            city: address.city.trim(),
            address: address.address.trim(),
          },
        ],
      })),
    updateAddress: (address) =>
      setState((prev) => ({
        ...prev,
        addresses: [
          {
            id: address.id || prev.addresses[0]?.id || uid("addr"),
            label: address.label.trim() || "التوصيل",
            city: address.city.trim(),
            address: address.address.trim(),
          },
        ],
      })),
    removeAddress: () => setState((prev) => ({ ...prev, addresses: [] })),
    setDefaultAddress: (_id) => {
      /* one delivery address only */
    },
    setPayment: async (no, status, currency) => {
      const order = await api.setOrderPayment(no, status);
      const now = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((o) =>
          o.no === no
            ? {
                ...order,
                paymentCurrency: currency ?? order.paymentCurrency,
                paidAt: status === "paid" ? now : undefined,
              }
            : o,
        ),
      }));
    },
    setInternalNotes: (no, internalNotes) =>
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((o) => (o.no === no ? { ...o, internalNotes } : o)),
      })),
  };
}
