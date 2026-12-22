import { queryOptions } from "@tanstack/react-query";
import { authApi } from "@fikra/services";
import { queryKeys } from "./keys.ts";

export function sessionQueryOptions() {
  return queryOptions({
    queryKey: queryKeys.session(),
    queryFn: () => authApi.me(),
  });
}
