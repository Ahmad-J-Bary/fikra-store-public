import { describe, expect, it } from "vitest";
import type { components } from "@fikra/api-client";
import { configureApiClient } from "@fikra/api-client";

describe("generated API client", () => {
  it("types a product priceUsd field from OpenAPI", () => {
    const product = { priceUsd: 12 } as components["schemas"]["Product"];
    expect(product.priceUsd).toBe(12);
  });

  it("exposes cookie-default client configuration", () => {
    expect(typeof configureApiClient).toBe("function");
    configureApiClient({});
  });

  it("keeps cookie credentials on the default web request", async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => {
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);
    const { request } = await import("@fikra/api-client");
    await request("/settings");
    expect(fetchMock).toHaveBeenCalled();
    expect(fetchMock.mock.calls[0]?.[1]?.credentials).toBe("include");
    vi.unstubAllGlobals();
  });
});
