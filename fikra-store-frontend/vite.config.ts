import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsConfigPaths from "vite-tsconfig-paths";

// TanStack Start's plugin already registers the router plugin (route tree generation),
// so it must not be added twice.
const devPort = Number(process.env["FIKRA_DEV_PORT"] ?? 8080);
const apiProxy = process.env["FIKRA_API_PROXY"] ?? "http://127.0.0.1:3000";

export default defineConfig({
  server: {
    host: "127.0.0.1",
    port: Number.isFinite(devPort) && devPort > 0 ? devPort : 8080,
    // Same-origin calls in development: the browser sends the session cookie
    // and no CORS check runs, whatever host name opens the page.
    proxy: {
      "/api": apiProxy,
      "/media": apiProxy,
    },
  },
  ssr: {
    noExternal: [
      "@fikra/api-client",
      "@fikra/hooks",
      "@fikra/query",
      "@fikra/i18n",
      "@fikra/lib",
      "@fikra/services",
      "@fikra/types",
      "@fikra/ui",
      "@fikra/utils",
    ],
  },
  plugins: [
    tsConfigPaths(),
    tailwindcss(),
    tanstackStart({ server: { entry: "server" } }),
    viteReact(),
  ],
});
