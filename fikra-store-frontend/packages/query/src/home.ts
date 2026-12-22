import { queryOptions, useQuery } from "@tanstack/react-query";
import { getHome } from "@fikra/services/public";
import { DEFAULT_HOME_BANNERS, DEFAULT_HOME_SECTIONS, type HomePayload } from "@fikra/types";
import { queryKeys } from "./keys.ts";

export function homeFallback(initial?: HomePayload): HomePayload {
  return initial ?? { banners: DEFAULT_HOME_BANNERS, sections: DEFAULT_HOME_SECTIONS };
}

export function homeQueryOptions() {
  return queryOptions({
    queryKey: queryKeys.home(),
    queryFn: () => getHome(),
  });
}

/** Read the homepage payload from the shared cache. */
export function useHomeQuery(initial?: HomePayload) {
  return useQuery({
    ...homeQueryOptions(),
    placeholderData: homeFallback(initial),
  });
}
