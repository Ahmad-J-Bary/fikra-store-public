import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("storefront PWA", () => {
  it("keeps API and media on the network and falls back to the offline page", () => {
    const worker = readFileSync("public/sw.js", "utf8");
    const store = readFileSync("src/routes/__root.tsx", "utf8");

    expect(worker).toMatch(/pathname\.startsWith\("\/api"\)/);
    expect(worker).toMatch(/pathname\.startsWith\("\/media"\)/);
    expect(worker).toContain("/offline.html");
    expect(store).toContain('rel: "manifest"');
    expect(store).toContain('navigator.serviceWorker.register("/sw.js")');
  });
});

describe("admin PWA", () => {
  it("registers a network-only worker and never writes a cache", () => {
    const worker = readFileSync("public/admin-sw.js", "utf8");
    const admin = readFileSync("apps/admin/src/routes/__root.tsx", "utf8");

    expect(worker).not.toContain("caches.");
    expect(worker).toContain("fetch(event.request)");
    expect(admin).toContain('href: "/admin-manifest.webmanifest"');
    expect(admin).toContain('navigator.serviceWorker.register("/admin-sw.js")');
  });
});
