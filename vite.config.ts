import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsConfigPaths from "vite-tsconfig-paths";

// TanStack Start's plugin already registers the router plugin (route tree generation),
// so it must not be added twice.
export default defineConfig({
  server: {
    host: "127.0.0.1",
    port: 8080,
    // Same-origin calls in development: the browser sends the session cookie
    // and no CORS check runs, whatever host name opens the page.
    proxy: {
      "/api": "http://127.0.0.1:3000",
      "/media": "http://127.0.0.1:3000",
    },
  },
  plugins: [
    tsConfigPaths(),
    tailwindcss(),
    tanstackStart({ server: { entry: "server" } }),
    viteReact(),
  ],
});
