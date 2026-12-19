/**
 * One fetch client for the store. Browser calls stay same-origin through the
 * Vite proxy. Server rendering uses an absolute API origin because Node does
 * not go through that proxy.
 */

function readEnv(name: string): string | undefined {
  if (typeof process !== "undefined" && process.env?.[name]) {
    return process.env[name];
  }
  return undefined;
}

function browserBase(): string {
  const fromVite =
    typeof import.meta !== "undefined"
      ? ((import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env?.[
          "VITE_API_URL"
        ] as string | undefined)
      : undefined;
  return fromVite ?? "/api/v1";
}

function serverBase(): string {
  const proxy = readEnv("FIKRA_API_PROXY") ?? "http://127.0.0.1:3000";
  const explicit = readEnv("FIKRA_API_ORIGIN");
  const origin = (explicit ?? proxy).replace(/\/$/, "");
  return `${origin}/api/v1`;
}

export function apiBase(): string {
  return typeof window === "undefined" ? serverBase() : browserBase();
}

/** API origin without the `/api/v1` suffix. Used to build file URLs. */
export function apiOrigin(): string {
  const base = apiBase();
  return /^https?:/.test(base) ? base.replace(/\/api\/v1\/?$/, "") : "";
}

/** Turn a media path from the API into a full URL the browser can load. */
export function mediaUrl(path?: string | null): string | undefined {
  if (!path) return undefined;
  if (/^(data:|blob:)/.test(path)) return path;
  if (/^(https?:)?\/\//.test(path)) return undefined;
  return `${apiOrigin()}${path.startsWith("/") ? path : `/${path}`}`;
}

export class ApiError extends Error {
  /** A machine readable reason from the API. Used to handle an error without a message. */
  code?: string;
}

export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const isForm = init?.body instanceof FormData;
  const options: RequestInit = isForm
    ? { credentials: "include", ...init }
    : { credentials: "include", headers: { "Content-Type": "application/json" }, ...init };
  let response: Response;
  try {
    response = await fetch(`${apiBase()}${path}`, options);
  } catch {
    throw new ApiError(`Cannot reach the API at ${apiBase()}. Is the backend running?`);
  }

  const text = await response.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text) as unknown;
    } catch {
      throw new ApiError(`Request failed (${response.status})`);
    }
  }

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
