import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("storefront PWA", () => {
  it("keeps API and media on the network and registers the worker only on the storefront", () => {
    const worker = readFileSync("public/sw.js", "utf8");
    const store = readFileSync("src/routes/__root.tsx", "utf8");
    const admin = readFileSync("apps/admin/src/routes/__root.tsx", "utf8");

    expect(worker).toMatch(/pathname\.startsWith\("\/api"\)/);
    expect(worker).toMatch(/pathname\.startsWith\("\/media"\)/);
    expect(store).toContain('rel: "manifest"');
    expect(store).toContain('navigator.serviceWorker.register("/sw.js")');
    expect(admin).not.toContain("serviceWorker");
  });
});