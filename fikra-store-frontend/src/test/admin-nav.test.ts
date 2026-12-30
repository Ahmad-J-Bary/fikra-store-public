import { describe, expect, it } from "vitest";
import { adminNavItems, isAdminNavActive } from "@/modules/admin/shell/admin-nav";

const item = (key: string) => adminNavItems.find((entry) => entry.key === key)!;

describe("admin navigation", () => {
  it("keeps home active only on /admin", () => {
    expect(isAdminNavActive(item("home"), "/admin")).toBe(true);
    expect(isAdminNavActive(item("home"), "/admin/orders")).toBe(false);
  });

  it("keeps orders active on an order page", () => {
    expect(isAdminNavActive(item("orders"), "/admin/orders/123")).toBe(true);
  });

  it("treats join requests, merchants, and marketers as one tab", () => {
    expect(isAdminNavActive(item("joinRequests"), "/admin/join-requests")).toBe(true);
    expect(isAdminNavActive(item("joinRequests"), "/admin/merchants")).toBe(true);
    expect(isAdminNavActive(item("joinRequests"), "/admin/marketers")).toBe(true);
  });

  it("does not mark products on another section", () => {
    expect(isAdminNavActive(item("products"), "/admin/categories")).toBe(false);
  });
});
