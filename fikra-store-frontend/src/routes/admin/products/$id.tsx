import { createFileRoute } from "@tanstack/react-router";
import { useApp } from "@/shared/lib/app-state";
import { AdminShell } from "@/modules/admin/AdminShell";
import { EmptyState } from "@/shared/kit";
import { ProductEditor } from "@/modules/admin/ProductEditor";

export const Route = createFileRoute("/admin/products/$id")({
  head: () => ({ meta: [{ title: "تعديل المنتج | إدارة المتجر" }] }),
  component: EditProduct,
});

function EditProduct() {
  const { id } = Route.useParams();
  const app = useApp();
  const product = app.products.find((item) => item.id === id);

  if (!product) {
    return (
      <AdminShell title={app.t("editor.editTitle")} description={app.t("adminProducts.emptyBody")}>
        <EmptyState
          title={app.t("adminProducts.emptyTitle")}
          body={app.t("adminProducts.emptyBody")}
        />
      </AdminShell>
    );
  }

  return <ProductEditor key={product.id} initial={product} />;
}
