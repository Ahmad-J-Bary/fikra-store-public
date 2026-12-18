import { Outlet } from "@tanstack/react-router";
import { StoreTheme } from "@/modules/storefront/theme/StoreTheme";
import { StoreChrome } from "@/modules/storefront/components/Chrome";

export function StoreLayout() {
  return (
    <StoreTheme>
      <StoreChrome>
        <Outlet />
      </StoreChrome>
    </StoreTheme>
  );
}
