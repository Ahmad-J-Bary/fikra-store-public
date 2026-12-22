import { useAppLocation } from "@/shared/navigation";

export function useActiveNav() {
  const location = useAppLocation();
  const params = new URLSearchParams(location.search);
  const onShop = location.pathname === "/shop";
  const offers = onShop && (params.get("offers") === "true" || params.get("offers") === "1");
  return {
    home: location.pathname === "/",
    shopAll: onShop && !offers,
    categories: location.pathname === "/categories",
    offers,
  };
}

