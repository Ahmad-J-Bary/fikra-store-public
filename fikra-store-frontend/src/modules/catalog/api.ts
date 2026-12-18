import type { Category, Product } from "@/shared/lib/mock";
import type { ApiCategory, ApiProduct } from "@/modules/api-shared/types";
import { toCategory, toProduct, productPayload, tierQuery } from "@/modules/api-shared/transform";
import { ensureAdminSession } from "@/modules/api-shared/session";
import { request } from "@/shared/lib/http";

export const catalogApi = {
  products: async (tier?: string, phone?: string): Promise<Product[]> =>
    (await request<ApiProduct[]>(`/products${tierQuery(tier, phone)}`)).map(toProduct),
  categories: async (tier?: string, phone?: string): Promise<Category[]> =>
    (await request<ApiCategory[]>(`/products/categories${tierQuery(tier, phone)}`)).map(toCategory),

  /** Every category with its visibility switches, for the admin screens. */
  adminCategories: async (): Promise<Category[]> => {
    await ensureAdminSession();
    return (await request<ApiCategory[]>("/admin/categories")).map(toCategory);
  },
  saveCategory: async (category: Category): Promise<Category> =>
    toCategory(
      await request<ApiCategory>(`/admin/categories/${encodeURIComponent(category.slug)}`, {
        method: "PUT",
        body: JSON.stringify({
          name_ar: category.name.ar,
          name_en: category.name.ar,
          active: category.active,
          image: category.image ?? "",
          order: category.order,
          visible_to_retail: category.visibleToRetail ?? true,
          visible_to_half: category.visibleToHalf ?? true,
          visible_to_wholesale: category.visibleToWholesale ?? true,
        }),
      }),
    ),
  deleteCategory: async (slug: string): Promise<void> => {
    await ensureAdminSession();
    await request<unknown>(`/admin/categories/${encodeURIComponent(slug)}`, {
      method: "DELETE",
    });
  },

  /** The tier the admin gave this phone number. Guests get retail. */
  deleteProduct: async (id: string): Promise<void> => {
    await ensureAdminSession();
    await request<unknown>(`/products/${encodeURIComponent(id)}`, { method: "DELETE" });
  },
  saveProduct: async (product: Product): Promise<Product> => {
    const isSaved = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      product.id,
    );
    const path = isSaved ? `/products/${encodeURIComponent(product.id)}` : "/products";
    return toProduct(
      await request<ApiProduct>(path, {
        method: isSaved ? "PUT" : "POST",
        body: JSON.stringify(productPayload(product)),
      }),
    );
  },
};
