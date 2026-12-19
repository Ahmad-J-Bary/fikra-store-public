import { useStoreBridge } from "./store-bridge-context.ts";

export function useCart() {
  const store = useStoreBridge();
  return {
    cart: store.cart,
    cartCount: store.cartCount,
    cartTotalUsd: store.cartTotalUsd,
    addToCart: store.addToCart,
    setQty: store.setQty,
    removeLine: store.removeLine,
    clearCart: store.clearCart,
  };
}
