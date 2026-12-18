import { createFileRoute } from "@tanstack/react-router";
import { StoreLayout } from "@/widgets/templates/StoreLayout";

export const Route = createFileRoute("/_store")({
  component: StoreLayout,
});
