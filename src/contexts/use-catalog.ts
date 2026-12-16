import { useCallback, useEffect, useMemo } from "react";
import type { PriceTier } from "@/lib/mock";
import { api } from "@/lib/api";
import { finalUsd, tierUnitUsd, tierVisible } from "@/lib/mock";
import { phoneDigits } from "@/lib/phone";
import { mergeCategories } from "./persistence";
import type { CartDetail, PersistedState, Role } from "./model";

export function useCatalog({ state, setState, customerTier }: {
  state: PersistedState;
  setState: React.Dispatch<React.SetStateAction<PersistedState>>;
  customerTier: PriceTier;
}) {
  // The catalog comes from the API. The API also drops the rows this customer type may not see.
  const reloadCatalog = useCallback(async () => {
    const phone = state.customer?.phone;
    const [products, categories] = await Promise.all([
      api.products(customerTier, phone),
      // The admin screens also need the categories that are hidden from this customer type.
      state.role === "admin"
        ? api.adminCategories().catch(() => api.categories(customerTier, phone))
        : api.categories(customerTier, phone),
    ]);
    setState((prev) => ({
      ...prev,
      products,
      categories: mergeCategories(categories, prev.categories),
    }));
  }, [customerTier, state.role, state.customer?.phone]);

  // Reload on every load, and again when the customer type changes.
  useEffect(() => {
    void reloadCatalog().catch(() => {
      /* the API may be offline; screens show their empty state */
    });
  }, [reloadCatalog, state.role, state.customer?.phone]);

  // The admin may change a product or a category in another tab. Refresh when this tab comes back.
  useEffect(() => {
    const refresh = () => void reloadCatalog().catch(() => {});
    const onVisibility = () => {
      if (document.visibilityState === "visible") refresh();
    };
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [reloadCatalog]);

  // After a customer signs in, ask the API which type the admin gave this phone.
  // The admin may change it later, so the lookup runs again when the tab comes back.
  useEffect(() => {
    const phone = state.customer?.phone;
    if (!phone) return;
    let cancelled = false;
    const load = () => {
      api
        .customerTier(phone)
        .then((tier) => {
          if (cancelled) return;
          setState((prev) =>
            prev.customer?.phone === phone
              ? {
                  ...prev,
                  priceTiers: { ...prev.priceTiers, [phoneDigits(phone)]: tier as PriceTier },
                }
              : prev,
          );
        })
        .catch(() => {
          /* API offline: the tier stays retail */
        });
    };
    load();
    window.addEventListener("focus", load);
    document.addEventListener("visibilitychange", load);
    return () => {
      cancelled = true;
      window.removeEventListener("focus", load);
      document.removeEventListener("visibilitychange", load);
    };
  }, [state.customer?.phone]);

  // A category the admin hides from a tier hides its products too.
  const storeCategories = useMemo(
    () =>
      state.categories.filter(
        (category) => category.active !== false && tierVisible(category, customerTier),
      ),
    [state.categories, customerTier],
  );

  const visibleCategorySlugs = useMemo(
    () => new Set(storeCategories.map((category) => category.slug)),
    [storeCategories],
  );

  // The rows this customer type may see. The API already drops the hidden ones.
  const storeProducts = useMemo(
    () =>
      state.products.filter(
        (p) =>
          p.status === "active" &&
          tierVisible(p, customerTier) &&
          (!p.category || visibleCategorySlugs.has(p.category)),
      ),
    [state.products, customerTier, visibleCategorySlugs],
  );

  const visibleProductIds = useMemo(() => new Set(storeProducts.map((p) => p.id)), [storeProducts]);

  // The customer may hold a product the admin hides later, or that leaves the catalog.
  // The cart drops those lines, so the order never fails on a hidden row.
  useEffect(() => {
    if (state.products.length === 0) return;
    setState((prev) => {
      const cart = prev.cart.filter((line) => visibleProductIds.has(line.productId));
      return cart.length === prev.cart.length ? prev : { ...prev, cart };
    });
  }, [visibleProductIds, state.products.length]);

  const cartDetails = useMemo<CartDetail[]>(
    () =>
      state.cart
        .map((line) => {
          const product = state.products.find((p) => p.id === line.productId);
          // A hidden product stays out of the cart, even before the cleanup runs.
          if (!product || !visibleProductIds.has(product.id)) return null;
          const unit = tierUnitUsd(product, customerTier, line.qty) ?? finalUsd(product);
          return { product, qty: line.qty, lineUsd: unit * line.qty };
        })
        .filter((x): x is CartDetail => x !== null),
    [state.cart, state.products, customerTier, visibleProductIds],
  );

  const cartCount = cartDetails.reduce((sum, l) => sum + l.qty, 0);
  const cartTotalUsd = cartDetails.reduce((sum, l) => sum + l.lineUsd, 0);
  const cartHasSoldOut = cartDetails.some((l) => l.product.availability === "soldout");
  const couponDiscountUsd = state.coupon ? Math.round(cartTotalUsd * state.coupon.pct) / 100 : 0;
  const cartGrandTotalUsd = Math.max(0, cartTotalUsd - couponDiscountUsd);

  return {
    reloadCatalog,
    storeCategories,
    storeProducts,
    cartDetails,
    cartCount,
    cartTotalUsd,
    cartHasSoldOut,
    couponDiscountUsd,
    cartGrandTotalUsd,
  };
}
