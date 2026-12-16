/**
 * Storefront state. The implementation lives in ./contexts/*: persistent base
 * state, catalog/cart, admin data, and action hooks. Pages keep using useApp().
 */
import { useMemo, type ReactNode } from "react";
import { maxQtyForTier } from "@/lib/app-types";
import { AppContext, type AppContextValue } from "@/contexts/app-context";
import { useBaseStore } from "@/contexts/use-base-store";
import { useCatalog } from "@/contexts/use-catalog";
import { useAdminData } from "@/contexts/use-admin-data";
import { useOrderCallbacks } from "@/contexts/use-order-callbacks";
import { useStorefrontActions } from "@/contexts/use-storefront-actions";
import { useAdminActions } from "@/contexts/use-admin-actions";

export type { Mode, Palette, Role, DeviceWidth, StoreStatus, SectionKey, Theme, StoreSettings, CartLine, CartDetail, CustomerSession, MediaQuota } from "@/contexts/model";
export { useApp } from "@/contexts/app-context";
export { AppProvider };

function AppProvider({ children }: { children: ReactNode }) {
  const base = useBaseStore();
  const { state, setState, patch, customerTier, device, t, money, date } = base;
  const catalog = useCatalog({ state, setState, customerTier });
  const data = useAdminData({
    state,
    setState,
    notifications: base.notifications,
    setNotifications: base.setNotifications,
    setNotificationsUnread: base.setNotificationsUnread,
    merchantApplications: base.merchantApplications,
    setMerchantApplications: base.setMerchantApplications,
    mediaQuota: base.mediaQuota,
    setMediaQuota: base.setMediaQuota,
  });
  const orders = useOrderCallbacks({
    state,
    setState,
    patch,
    reloadCatalog: catalog.reloadCatalog,
  });
  const storefront = useStorefrontActions({ state, setState, patch, customerTier });
  const admin = useAdminActions({
    state,
    setState,
    patch,
    persistProduct: data.persistProduct,
    patchProduct: data.patchProduct,
    logActivity: data.logActivity,
    mediaQuota: data.mediaQuota,
    refreshMedia: data.refreshMedia,
    uploadMedia: data.uploadMedia,
    deleteMedia: data.deleteMedia,
    notifications: base.notifications,
    notificationsUnread: base.notificationsUnread,
    refreshNotifications: data.refreshNotifications,
    markNotificationsRead: data.markNotificationsRead,
    reloadAdminOrders: data.reloadAdminOrders,
    merchantApplications: base.merchantApplications,
    rejectMerchantApplication: data.rejectMerchantApplication,
    setMerchantApplications: base.setMerchantApplications,
    setDevice: base.setDevice,
  });

  const value = useMemo<AppContextValue>(
    () => ({
      ...state,
      dir: "rtl",
      isRtl: true,
      device,
      setDevice: base.setDevice,
      canOrder: state.storeStatus === "active",
      cartDetails: catalog.cartDetails,
      cartCount: catalog.cartCount,
      cartTotalUsd: catalog.cartTotalUsd,
      cartHasSoldOut: catalog.cartHasSoldOut,
      coupon: state.coupon,
      couponDiscountUsd: catalog.couponDiscountUsd,
      cartGrandTotalUsd: catalog.cartGrandTotalUsd,
      customerTier,
      maxQty: maxQtyForTier(state.settings, customerTier),
      storeCategories: catalog.storeCategories,
      t,
      money,
      date,
      activeProducts: catalog.storeProducts,
      categoryName: (slug: string) =>
        state.categories.find((c) => c.slug === slug)?.name[state.lang] ?? "",
      productById: (id: string) => state.products.find((p) => p.id === id),
      cartQty: (productId: string) =>
        state.cart.find((l) => l.productId === productId)?.qty ?? 0,
      ...orders,
      ...storefront,
      ...admin,
    }),
    [state, device, customerTier, catalog, orders, storefront, admin, t, money, date],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
