import { createFileRoute, Outlet } from "@tanstack/react-router";
import { StoreTheme } from "@/components/theme/StoreTheme";
import { StoreChrome } from "@/components/store/Chrome";

export const Route = createFileRoute("/_store")({
  component: StoreLayout,
});

function StoreLayout() {
  return (
    <StoreTheme>
      <StoreChrome>
        <Outlet />
      </StoreChrome>
    </StoreTheme>
  );
}
