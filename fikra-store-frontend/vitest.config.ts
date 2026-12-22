import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "@fikra/api-client": path.resolve(__dirname, "./packages/api-client/src/index.ts"),
      "@fikra/query": path.resolve(__dirname, "./packages/query/src/index.ts"),
      "@fikra/hooks": path.resolve(__dirname, "./packages/hooks/src/index.ts"),
      "@fikra/i18n": path.resolve(__dirname, "./packages/i18n/src/index.ts"),
      "@fikra/lib": path.resolve(__dirname, "./packages/lib/src/index.ts"),
      "@fikra/services/public": path.resolve(__dirname, "./packages/services/src/public.ts"),
      "@fikra/services/admin": path.resolve(__dirname, "./packages/services/src/admin.ts"),
      "@fikra/services/types": path.resolve(
        __dirname,
        "./packages/services/src/api-shared/types.ts",
      ),
      "@fikra/services/transform": path.resolve(
        __dirname,
        "./packages/services/src/api-shared/transform.ts",
      ),
      "@fikra/services/session": path.resolve(
        __dirname,
        "./packages/services/src/api-shared/session.ts",
      ),
      "@fikra/services": path.resolve(__dirname, "./packages/services/src/index.ts"),
      "@fikra/types": path.resolve(__dirname, "./packages/types/src/index.ts"),
      "@fikra/ui": path.resolve(__dirname, "./packages/ui/src/index.ts"),
      "@fikra/utils": path.resolve(__dirname, "./packages/utils/src/index.ts"),
    },
  },
});
