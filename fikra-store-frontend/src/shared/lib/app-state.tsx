/**
 * Storefront state. The implementation lives in ./contexts/*: persistent base
 * state, catalog/cart, admin data, and action hooks. Pages keep using useApp().
 */
import { useMemo, type ReactNode } from "react";
import { useAppLocation } from "@/shared/navigation";
import { AppContext, type AppContextValue } from "@/app/contexts/app-context";
import { themeForMode } from "@/shared/lib/palettes";
import { ThemeRoot } from "@/shared/brand/ThemeRoot";
import { useBaseStore } from "@/app/contexts/use-base-store";
import { useCatalog } from "@/app/contexts/use-catalog";
import { useAdminData } from "@/app/contexts/use-admin-data";
import { useOrderCallbacks } from "@/app/contexts/use-order-callbacks";
import { useStorefrontActions } from "@/app/contexts/use-storefront-actions";
import { useAdminActions } from "@/app/contexts/use-admin-actions";
import { StoreBridgeProvider } from "@fikra/hooks";
import { blocksDiscountCoupon } from "@/shared/lib/store-session";

export type {
  Mode,
  Palette,
  Role,
  DeviceWidth,
  StoreStatus,
  SectionKey,
  Theme,
  StoreSettings,
  CartLine,
  CartDetail,
  CustomerSession,
  MediaQuota,
} from "@/app/contexts/model";
export { useApp } from "@/app/contexts/app-context";
export { AppProvider };

function AppProvider({
  children,
  surface = "store",
}: {
  children: ReactNode;
  surface?: "store" | "admin";
}) {
  const base = useBaseStore(surface);
  const {
    state,
    setState,
    patch,
    customerTier,
    device,
    hydrated,
    sessionChecked,
    customerOrdersReady,
    reloadCustomerOrders,
    marketerSignedIn,
    marketerMe,
    blocksMarketerJoin,
    refreshProgramSession,
    t,
    money,
    date,
  } = base;
  const marketerPersonalPct =
    marketerMe?.status === "active" && marketerMe.personalDiscountEnabled
      ? marketerMe.personalDiscountPct
      : 0;
  const blocksCoupon = blocksDiscountCoupon(customerTier, marketerSignedIn);
  const catalog = useCatalog({
    state,
    setState,
    customerTier,
    marketerPersonalPct,
    blocksCoupon,
  });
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
    enabled: surface === "admin",
  });
  const orders = useOrderCallbacks({
    state,
    setState,
    patch,
    reloadCatalog: catalog.reloadCatalog,
    customerTier,
    marketerSignedIn,
  });
  const storefront = useStorefrontActions({
    state,
    setState,
    patch,
    customerTier,
    refreshProgramSession,
    surface,
  });
  const { pathname } = useAppLocation();
  const surfaceMode =
    surface === "admin" || pathname.startsWith("/admin") ? state.adminMode : state.customerMode;
  const theme = useMemo(() => themeForMode(state.theme, surfaceMode), [state.theme, surfaceMode]);
  const admin = useAdminActions({
    state,
    setState,
    patch,
    persistProduct: data.persistProduct,
    patchProduct: data.patchProduct,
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
      theme,
      storeTheme: state.theme,
      dir: "rtl",
      isRtl: true,
      hydrated,
      device,
      setDevice: base.setDevice,
      canOrder: state.storeStatus === "active",
      cartDetails: catalog.cartDetails,
      cartCount: catalog.cartCount,
      cartTotalUsd: catalog.cartTotalUsd,
      cartHasSoldOut: catalog.cartHasSoldOut,
      catalogReady: catalog.catalogReady,
      reloadCatalog: catalog.reloadCatalog,
      coupon: state.coupon,
      couponDiscountUsd: catalog.couponDiscountUsd,
      cartGrandTotalUsd: catalog.cartGrandTotalUsd,
      customerTier,
      sessionChecked,
      customerOrdersReady,
      reloadCustomerOrders,
      marketerSignedIn,
      marketerMe,
      blocksMarketerJoin,
      refreshProgramSession,
      storeCategories: catalog.storeCategories,
      t,
      money,
      date,
      activeProducts: catalog.storeProducts,
      categoryName: (slug: string) =>
        state.categories.find((c) => c.slug === slug)?.name[state.lang] ?? "",
      productById: (id: string) => state.products.find((p) => p.id === id),
      cartQty: (productId: string, colorId?: string | null) =>
        state.cart.find(
          (l) => l.productId === productId && (l.colorId ?? null) === (colorId ?? null),
        )?.qty ?? 0,
      ...orders,
      ...storefront,
      ...admin,
    }),
    [
      state,
      theme,
      device,
      hydrated,
      customerTier,
      sessionChecked,
      customerOrdersReady,
      reloadCustomerOrders,
      marketerSignedIn,
      marketerMe,
      marketerPersonalPct,
      blocksMarketerJoin,
      refreshProgramSession,
      catalog,
      orders,
      storefront,
      admin,
      t,
      money,
      date,
    ],
  );

  return (
    <AppContext.Provider value={value}>
      <StoreBridgeProvider
        value={{
          role: state.role,
          customer: state.customer,
          cart: state.cart,
          cartCount: catalog.cartCount,
          cartTotalUsd: catalog.cartTotalUsd,
          addToCart: storefront.addToCart,
          setQty: storefront.setQty,
          removeLine: storefront.removeLine,
          clearCart: storefront.clearCart,
          signOut: storefront.signOut,
        }}
      >
        <ThemeRoot />
        {children}
      </StoreBridgeProvider>
    </AppContext.Provider>
  );
}
