/** Public storefront origin. Admin screens open customer pages on this host. */
export function storefrontUrl(path = "/"): string {
  const origin = String(import.meta.env["VITE_STORE_ORIGIN"] ?? "http://127.0.0.1:8090").replace(
    /\/$/,
    "",
  );
  return `${origin}${path.startsWith("/") ? path : `/${path}`}`;
}
