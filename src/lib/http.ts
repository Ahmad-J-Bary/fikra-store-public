/**
 * One fetch client for the whole storefront. It reads `code` from the API error
 * shape `{ success, error, code }` so screens can react without parsing text.
 */

// In development the dev server proxies `/api` and `/media` to the backend, so a
// relative path keeps the call same-origin and the cookie works on any host.
const BASE = (import.meta.env["VITE_API_URL"] as string | undefined) ?? "/api/v1";

/** API origin without the `/api/v1` suffix. Used to build file URLs. */
export const API_ORIGIN = /^https?:/.test(BASE) ? BASE.replace(/\/api\/v1\/?$/, "") : "";

/** Turn a media path from the API into a full URL the browser can load. */
export function mediaUrl(path?: string | null): string | undefined {
  if (!path) return undefined;
  if (/^(https?:|data:|blob:)/.test(path)) return path;
  return `${API_ORIGIN}${path.startsWith("/") ? path : `/${path}`}`;
}

export class ApiError extends Error {
  /** A machine readable reason from the API. Used to handle an error without a message. */
  code?: string;
}

export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const isForm = init?.body instanceof FormData;
  // The browser sets the multipart boundary itself, so FormData gets no header.
  const options: RequestInit = isForm
    ? { credentials: "include", ...init }
    : { credentials: "include", headers: { "Content-Type": "application/json" }, ...init };
  let response: Response;
  try {
    response = await fetch(`${BASE}${path}`, options);
  } catch {
    throw new ApiError(`Cannot reach the API at ${BASE}. Is the backend running?`);
  }

  const text = await response.text();
  const data: unknown = text ? JSON.parse(text) : null;

  if (!response.ok) {
    const message =
      typeof data === "object" && data !== null && "error" in data
        ? String((data as { error: unknown }).error)
        : `Request failed (${response.status})`;
    const code =
      typeof data === "object" && data !== null && "code" in data
        ? String((data as { code: unknown }).code)
        : undefined;
    const error = new ApiError(message);
    if (code) error.code = code;
    throw error;
  }

  return data as T;
}
