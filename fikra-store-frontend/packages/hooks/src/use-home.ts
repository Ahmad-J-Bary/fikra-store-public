import { homeFallback, useHomeQuery } from "@fikra/query";
import type { HomePayload } from "@fikra/types";

/** Load the public homepage payload after mount. Prefer a route loader for SSR. */
export function useHome(initial?: HomePayload) {
  const fallback = homeFallback(initial);
  const query = useHomeQuery(initial);
  return query.data ?? fallback;
}
