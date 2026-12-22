import type { Category, Product } from "@fikra/types";
import type { ApiCategory, ApiProduct } from "./api-shared/types.ts";
import { toCategory, toProduct, productPayload, tierQuery } from "./api-shared/transform.ts";
import { ensureAdminSession } from "./api-shared/session.ts";
import { request } from "@fikra/api-client";

export const catalogApi = {
  products: async (tier?: string, phone?: string): Promise<Product[]> =>
    (await request<ApiProduct[]>(`/products${tierQuery(tier, phone)}`)).map(toProduct),
  /** Admin catalog keeps drafts and the half/wholesale prices the table needs. */
  adminProducts: async (): Promise<Product[]> => {
    await ensureAdminSession();
    return (await request<ApiProduct[]>("/products")).map(toProduct);
  },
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
  reorderCategories: async (slugs: string[]): Promise<Category[]> => {
    await ensureAdminSession();
    return (
      await request<ApiCategory[]>("/admin/categories/reorder", {
        method: "PUT",
        body: JSON.stringify({ slugs }),
      })
    ).map(toCategory);
  },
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
