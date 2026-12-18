import { createFileRoute } from "@tanstack/react-router";
import { StoreUnavailable } from "@/modules/storefront/components/Chrome";

export const Route = createFileRoute("/_store/store-unavailable")({
  head: () => ({ meta: [{ title: "المتجر غير متاح | متجر فكرة" }] }),
  component: StoreUnavailable,
});
