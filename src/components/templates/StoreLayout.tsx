import { Outlet } from "@tanstack/react-router";
import { StoreTheme } from "@/components/theme/StoreTheme";
import { StoreChrome } from "@/components/store/Chrome";

export function StoreLayout() {
  return (
    <StoreTheme>
      <StoreChrome>
        <Outlet />
      </StoreChrome>
    </StoreTheme>
  );
}
