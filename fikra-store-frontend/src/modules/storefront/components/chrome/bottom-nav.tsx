import { AppLink, useAppLocation } from "@/shared/navigation";
import { BadgePercent, Grid2x2, Heart, House, Package, User } from "lucide-react";
import { useApp } from "@/shared/lib/app-state";
import { cn } from "@/shared/lib/utils";
import { useActiveNav } from "./use-active-nav";

export function BottomNav() {
  const app = useApp();
  const { t } = app;
  const location = useAppLocation();
  const pathname = location.pathname;
  const active = useActiveNav();
  const items = [
    { to: "/" as const, label: t("store.tabHome"), Icon: House, active: active.home },
    {
      to: "/shop" as const,
      label: t("store.products"),
      Icon: Package,
      active: active.shopAll,
      exactSearch: true,
    },
    {
      to: "/categories" as const,
      label: t("store.categories"),
      Icon: Grid2x2,
      active: active.categories,
    },
    {
      to: "/favorites" as const,
      label: t("store.favorites"),
      Icon: Heart,
      active: pathname === "/favorites",
      count: app.favorites.length,
    },
    {
      to: "/shop" as const,
      search: { offers: true as const },
      label: t("store.offers"),
      Icon: BadgePercent,
      active: active.offers,
      exactSearch: true,
    },
    {
      to: (!app.hydrated || (app.role === "customer" && app.customer) ? "/account" : "/login") as
        | "/account"
        | "/login",
      search:
        !app.hydrated || (app.role === "customer" && app.customer)
          ? { tab: "profile" as const }
          : undefined,
      label: t("store.account"),
      Icon: User,
      active: pathname === "/account" || pathname.startsWith("/account/") || pathname === "/login",
    },
  ];

  return (
    <nav
      data-chrome
      aria-label={t("store.bottomNav")}
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
    >
      <div className="grid h-16 grid-cols-6">
        {items.map(({ to, search, label, Icon, active: isActive, count, exactSearch }) => (
          <AppLink
            key={`${to}-${label}`}
            href={
              search
                ? `${to}?${new URLSearchParams(
                    Object.entries(search).map(([key, value]) => [key, String(value)]),
                  ).toString()}`
                : to
            }
            {...(exactSearch ? { activeOptions: { exact: true, includeSearch: true } } : {})}
            aria-current={isActive ? "page" : undefined}
            aria-label={count ? `${label} (${count})` : label}
            className={cn(
              "relative flex min-h-11 min-w-0 flex-col items-center justify-center gap-0.5 px-0.5 text-[10px] font-bold leading-none transition-colors",
              isActive ? "text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            <span
              className={cn(
                "relative grid size-7 place-items-center rounded-lg",
                isActive && "bg-primary text-primary-foreground",
              )}
            >
              <Icon className="size-4" aria-hidden />
              {count ? (
                <span className="ltr-iso absolute -inset-e-1.5 -top-1 grid min-w-4 place-items-center rounded-full bg-foreground px-1 text-[9px] font-black text-background">
                  {count}
                </span>
              ) : null}
            </span>
            <span className="max-w-full truncate">{label}</span>
          </AppLink>
        ))}
      </div>
    </nav>
  );
}
