import { createFileRoute } from "@tanstack/react-router";
import { ProductEditor } from "@/components/admin/ProductEditor";

export const Route = createFileRoute("/admin/products/new")({
  head: () => ({ meta: [{ title: "منتج جديد | إدارة المتجر" }] }),
  component: NewProduct,
});

function NewProduct() {
  return <ProductEditor />;
}
