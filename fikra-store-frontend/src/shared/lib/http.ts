/** Re-export the shared transport so existing imports keep working. */
export { ApiError, mediaUrl, request } from "@fikra/lib";

import { apiOrigin } from "@fikra/lib";

/** API origin without `/api/v1`. Empty in the browser because the proxy keeps calls same-origin. */
export const API_ORIGIN = apiOrigin();
