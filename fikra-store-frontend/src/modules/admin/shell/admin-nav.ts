import { Home, Package, ShoppingBag, Tags, UserPlus, Users, type LucideIcon } from "lucide-react";

export type AdminNavKey =
  "home" | "orders" | "customers" | "joinRequests" | "categories" | "products";

export type AdminNavItem = {
  key: AdminNavKey;
  href: string;
  labelKey: string;
  Icon: LucideIcon;
  exact?: boolean;
  /** Extra path prefixes that also count as this tab, e.g. old merchant routes. */
  prefixes?: string[];
  badge?: "orders" | "join";
};

export const adminNavItems: AdminNavItem[] = [
  { key: "home", href: "/admin", labelKey: "admin.navHome", Icon: Home, exact: true },
  {
    key: "orders",
    href: "/admin/orders",
    labelKey: "admin.navOrders",
    Icon: ShoppingBag,
    badge: "orders",
  },
  { key: "customers", href: "/admin/customers", labelKey: "admin.navCustomers", Icon: Users },
  {
    key: "joinRequests",
    href: "/admin/join-requests",
    labelKey: "admin.navJoinRequests",
    Icon: UserPlus,
    prefixes: ["/admin/merchants", "/admin/marketers"],
    badge: "join",
  },
  { key: "categories", href: "/admin/categories", labelKey: "admin.navCategories", Icon: Tags },
  { key: "products", href: "/admin/products", labelKey: "admin.navProducts", Icon: Package },
];

export function isAdminNavActive(item: AdminNavItem, pathname: string): boolean {
  const paths = item.prefixes ? [item.href, ...item.prefixes] : [item.href];
  return paths.some((path) =>
    item.exact ? pathname === path : pathname === path || pathname.startsWith(`${path}/`),
  );
}
