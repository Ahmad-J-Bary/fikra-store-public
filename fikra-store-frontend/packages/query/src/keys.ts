/** Cache keys shared by the web app and later Next.js or Tauri clients. */
export const queryKeys = {
  home: () => ["home"] as const,
  products: (tier?: string, phone?: string) => ["products", tier ?? "", phone ?? ""] as const,
  session: () => ["session"] as const,
};
