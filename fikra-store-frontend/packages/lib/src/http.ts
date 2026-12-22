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

type HttpConfig = {
  /** Optional Bearer token for a later app client. The web store leaves this unset and keeps the cookie. */
  getToken?: () => string | undefined;
};

let httpConfig: HttpConfig = {};

/** Configure optional Bearer auth. Cookie credentials stay on for the live web client. */
export function configureHttp(config: HttpConfig) {
  httpConfig = config;
}

function withAuthHeaders(init: RequestInit | undefined, isForm: boolean): Headers {
  const headers = new Headers(init?.headers);
  if (!isForm && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const token = httpConfig.getToken?.();
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  return headers;
}

export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const isForm = init?.body instanceof FormData;
  const options: RequestInit = {
    credentials: "include",
    ...init,
    headers: withAuthHeaders(init, isForm),
  };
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
    const record =
      typeof data === "object" && data !== null ? (data as Record<string, unknown>) : null;
    const messagesValue = record?.["messages"];
    const messages =
      messagesValue && typeof messagesValue === "object"
        ? (messagesValue as Record<string, unknown>)
        : null;
    const arabic = messages?.["ar"];
    const message =
      record && "error" in record
        ? String(record["error"])
        : typeof arabic === "string"
          ? arabic
          : `Request failed (${response.status})`;
    const code = record && "code" in record ? String(record["code"]) : undefined;
    const error = new ApiError(message);
    if (code) error.code = code;
    throw error;
  }

  return data as T;
}
