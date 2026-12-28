import { AppLink } from "@/shared/navigation";
import { Heart, Search, ShoppingBag, User } from "lucide-react";
import { useApp } from "@/shared/lib/app-state";
import { hasStoreAccount } from "@/shared/lib/store-session";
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
      <AppLink
        href="/favorites"
        className={cn(iconBtn, "max-md:hidden")}
        aria-label={`${t("store.favorites")} (${app.favorites.length})`}
      >
        <Heart className="size-5" aria-hidden />
        {app.favorites.length > 0 && (
          <span className={headerBadge}>{app.favorites.length}</span>
        )}
      </AppLink>
      {!app.hydrated || hasStoreAccount(app) ? (
        <AppLink
          href="/account?tab=profile"
          className={cn(iconBtn, "max-md:hidden")}
          aria-label={t("store.account")}
        >
          <User className="size-5" aria-hidden />
        </AppLink>
      ) : (
        <AppLink
          href="/login"
          className={cn(iconBtn, "max-md:hidden")}
          aria-label={t("store.account")}
        >
          <User className="size-5" aria-hidden />
        </AppLink>
      )}
      <AppLink
        href="/cart"
        className={iconBtn}
        aria-label={`${t("store.cart")} (${app.cartCount})`}
      >
        <ShoppingBag className="size-5" aria-hidden />
        {app.cartCount > 0 && <span className={headerBadge}>{app.cartCount}</span>}
      </AppLink>
    </div>
  );
}
