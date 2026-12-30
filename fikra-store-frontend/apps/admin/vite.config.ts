import path from "node:path";
import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsConfigPaths from "vite-tsconfig-paths";

const repoRoot = path.resolve(__dirname, "../..");
const adminSrc = path.resolve(__dirname, "src");
const sharedSrc = path.resolve(repoRoot, "src");
const devPort = Number(process.env["FIKRA_ADMIN_PORT"] ?? 8091);
const apiProxy = process.env["FIKRA_API_PROXY"] ?? "http://127.0.0.1:3000";

export default defineConfig({
  publicDir: path.resolve(repoRoot, "public"),
  server: {
    host: "127.0.0.1",
    port: Number.isFinite(devPort) && devPort > 0 ? devPort : 8091,
    proxy: {
      "/api": apiProxy,
      "/media": apiProxy,
    },
  },
  resolve: {
    alias: [
      { find: "@/routes", replacement: path.resolve(adminSrc, "routes") },
      { find: "@", replacement: sharedSrc },
    ],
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
    tsConfigPaths({ projects: [path.resolve(__dirname, "tsconfig.json")] }),
    tailwindcss(),
    tanstackStart({ server: { entry: "server" } }),
    viteReact(),
  ],
});
