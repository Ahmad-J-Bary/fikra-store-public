import { useLocation } from "@tanstack/react-router";

export function useActiveNav() {
  const location = useLocation();
  const params = new URLSearchParams(location.searchStr.replace(/^\?/, ""));
  const onShop = location.pathname === "/shop";
  const offers = onShop && (params.get("offers") === "true" || params.get("offers") === "1");
  return {
    home: location.pathname === "/",
    shopAll: onShop && !offers,
    categories: location.pathname === "/categories",
    offers,
  };
}

