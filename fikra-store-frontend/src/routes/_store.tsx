import { createFileRoute } from "@tanstack/react-router";
import { StoreLayout } from "@/components/templates/StoreLayout";

export const Route = createFileRoute("/_store")({
  component: StoreLayout,
});
