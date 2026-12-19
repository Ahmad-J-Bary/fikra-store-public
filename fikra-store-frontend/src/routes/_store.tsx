import { createFileRoute } from "@tanstack/react-router";
import { StoreLayout } from "@/modules/storefront/layout/StoreLayout";

export const Route = createFileRoute("/_store")({
  component: StoreLayout,
});
