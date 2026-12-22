import { queryOptions } from "@tanstack/react-query";
import { catalogApi } from "@fikra/services";
import { queryKeys } from "./keys.ts";

export function productsQueryOptions(tier?: string, phone?: string) {
  return queryOptions({
    queryKey: queryKeys.products(tier, phone),
    queryFn: () => catalogApi.products(tier, phone),
  });
}
