import { createFileRoute, Outlet } from "@tanstack/react-router";
import { StoreLayout } from "@/modules/storefront/layout/StoreLayout";

export const Route = createFileRoute("/_store")({
  component: StoreRoute,
});

function StoreRoute() {
  return (
    <StoreLayout>
      <Outlet />
    </StoreLayout>
  );
}
