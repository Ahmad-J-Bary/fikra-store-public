import { Link } from "@tanstack/react-router";
import { Heart, Search, ShoppingBag, User } from "lucide-react";
import { useApp } from "@/shared/lib/app-state";
import { cn } from "@/shared/lib/utils";
import { ModeToggle } from "./mode-toggle";
import { headerBadge, iconBtn } from "./chrome-styles";

export function HeaderActions({
  onOpenSearch,
  searchOpen,
}: {
  onOpenSearch: () => void;
  searchOpen: boolean;
}) {
  const app = useApp();
  const { t } = app;
  return (
    <div className="ms-auto flex shrink-0 items-center gap-1">
      <button
        type="button"
        className={cn(iconBtn, "lg:hidden")}
        aria-label={t("common.search")}
        aria-expanded={searchOpen}
        onClick={onOpenSearch}
      >
        <Search className="size-5" aria-hidden />
      </button>
      <ModeToggle />
      <Link
        to="/favorites"
        className={cn(iconBtn, "max-md:hidden")}
        aria-label={`${t("store.favorites")} (${app.favorites.length})`}
      >
        <Heart className="size-5" aria-hidden />
        {app.favorites.length > 0 && (
          <span className={headerBadge}>{app.favorites.length}</span>
        )}
      </Link>
      {!app.hydrated || (app.role === "customer" && app.customer) ? (
        <Link
          to="/account"
          search={{ tab: "profile" }}
          className={cn(iconBtn, "max-md:hidden")}
          aria-label={t("store.account")}
        >
          <User className="size-5" aria-hidden />
        </Link>
      ) : (
        <Link
          to="/login"
          className={cn(iconBtn, "max-md:hidden")}
          aria-label={t("store.account")}
        >
          <User className="size-5" aria-hidden />
        </Link>
      )}
      <Link
        to="/cart"
        className={iconBtn}
        aria-label={`${t("store.cart")} (${app.cartCount})`}
      >
        <ShoppingBag className="size-5" aria-hidden />
        {app.cartCount > 0 && <span className={headerBadge}>{app.cartCount}</span>}
      </Link>
    </div>
  );
}
