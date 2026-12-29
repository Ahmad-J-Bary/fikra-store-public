import { useCallback, useEffect, useMemo, useState } from "react";
import type { PriceTier } from "@/shared/lib/mock";
import { api } from "@/shared/lib/api";
import { customerPriceUsd, offeredToTier, tierVisible } from "@/shared/lib/mock";
import { phoneDigits } from "@/shared/lib/phone";
import { mergeCategories } from "./persistence";
import type { CartDetail, CartLine, PersistedState, Role } from "./model";

export function useCatalog({
  state,
  setState,
  customerTier,
  marketerPersonalPct = 0,
  blocksCoupon = false,
}: {
  state: PersistedState;
  setState: React.Dispatch<React.SetStateAction<PersistedState>>;
  customerTier: PriceTier;
  marketerPersonalPct?: number;
  blocksCoupon?: boolean;
}) {
  const [catalogReady, setCatalogReady] = useState(false);
  // The catalog comes from the API. The API also drops the rows this customer type may not see.
  const reloadCatalog = useCallback(async () => {
    try {
      const phone = state.customer?.phone;
      const [products, categories] = await Promise.all([
        // Admin rows must include half and wholesale prices, which the guest catalog hides.
        state.role === "admin" ? api.adminProducts() : api.products(customerTier, phone),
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
    } finally {
      setCatalogReady(true);
    }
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
      state.categories
        .filter((category) => category.active !== false && tierVisible(category, customerTier))
        .sort((a, b) => a.order - b.order || a.name.ar.localeCompare(b.name.ar, "ar")),
    [state.categories, customerTier],
  );

  const visibleCategorySlugs = useMemo(
    () => new Set(storeCategories.map((category) => category.slug)),
    [storeCategories],
  );

  const knownCategorySlugs = useMemo(
    () => new Set(state.categories.map((category) => category.slug)),
    [state.categories],
  );

  // The rows this customer type may see. A merchant tier also needs its own price.
  // A missing category row does not hide the product; a hidden category does.
  const storeProducts = useMemo(
    () =>
      state.products.filter((p) => {
        if (p.status !== "active" || !offeredToTier(p, customerTier)) return false;
        if (!p.category || !knownCategorySlugs.has(p.category)) return true;
        return visibleCategorySlugs.has(p.category);
      }),
    [state.products, customerTier, visibleCategorySlugs, knownCategorySlugs],
  );

  const visibleProductIds = useMemo(() => new Set(storeProducts.map((p) => p.id)), [storeProducts]);

  // Do not clean the cart while the signed-in customer's price type is still unknown.
  const customerPhone = state.customer?.phone ?? "";
  const tierPending =
    customerPhone !== "" && state.priceTiers[phoneDigits(customerPhone)] === undefined;

  // Keep the cart clean: drop lines for hidden or removed products, drop a line
  // whose chosen color no longer exists, merge duplicate lines and fix bad quantities.
  useEffect(() => {
    if (state.products.length === 0 || tierPending) return;
    setState((prev) => {
      const seen = new Map<string, number>();
      const next: CartLine[] = [];
      for (const line of prev.cart) {
        if (!line || typeof line.productId !== "string") continue;
        const productId: string = line.productId;
        const product = prev.products.find((p) => p.id === productId);
        if (!product || !visibleProductIds.has(product.id)) continue;
        const colorId =
          typeof line.colorId === "string" && line.colorId.trim() ? line.colorId : null;
        if (colorId && !(product.colors ?? []).some((color) => color.id === colorId)) continue;
        const qty = Number.isFinite(line.qty) && line.qty >= 1 ? Math.floor(line.qty) : 1;
        const key = `${productId}::${colorId ?? ""}`;
        const at = seen.get(key);
        const current = at === undefined ? undefined : next[at];
        if (at === undefined || !current) {
          seen.set(key, next.length);
          next.push({ productId, colorId, qty });
        } else {
          next[at] = { ...current, qty: current.qty + qty };
        }
      }
      let same = next.length === prev.cart.length;
      if (same) {
        for (let index = 0; index < next.length; index += 1) {
          const line = next[index];
          const before = prev.cart[index];
          if (!line || !before) {
            same = false;
            break;
          }
          if (
            line.productId !== before.productId ||
            (line.colorId ?? null) !== (before.colorId ?? null) ||
            line.qty !== before.qty
          ) {
            same = false;
            break;
          }
        }
      }
      if (same) return prev;
      return { ...prev, cart: next, coupon: next.length === 0 ? null : prev.coupon };
    });
  }, [visibleProductIds, state.products, tierPending]);

  const cartDetails = useMemo<CartDetail[]>(
    () =>
      state.cart
        .map((line) => {
          const product = state.products.find((p) => p.id === line.productId);
          // A hidden product stays out of the cart, even before the cleanup runs.
          if (!product || !visibleProductIds.has(product.id)) return null;
          const unit = customerPriceUsd(product, customerTier);
          if (unit == null) return null;
          const colorId = line.colorId ?? null;
          const color = colorId ? product.colors?.find((item) => item.id === colorId) : undefined;
          return { product, color, colorId, qty: line.qty, lineUsd: unit * line.qty };
        })
        .filter((x): x is CartDetail => x !== null),
    [state.cart, state.products, customerTier, visibleProductIds],
  );

  const cartCount = cartDetails.reduce((sum, l) => sum + l.qty, 0);
  const cartTotalUsd = cartDetails.reduce((sum, l) => sum + l.lineUsd, 0);
  const cartHasSoldOut = cartDetails.some((l) => l.product.availability === "soldout");
  useEffect(() => {
    if (!blocksCoupon || !state.coupon) return;
    setState((prev) => (prev.coupon ? { ...prev, coupon: null } : prev));
  }, [blocksCoupon, setState, state.coupon]);

  const discountPct =
    marketerPersonalPct > 0 ? marketerPersonalPct : blocksCoupon ? 0 : (state.coupon?.pct ?? 0);
  const couponDiscountUsd = discountPct > 0 ? Math.round(cartTotalUsd * discountPct) / 100 : 0;
  const cartGrandTotalUsd = Math.max(0, cartTotalUsd - couponDiscountUsd);

  return {
    reloadCatalog,
    catalogReady,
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
