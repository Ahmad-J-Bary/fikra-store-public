import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { useApp } from "@/lib/app-state";
import { CartContents } from "@/components/store/Chrome";

export const Route = createFileRoute("/_store/cart")({
  head: () => ({ meta: [{ title: "سلة الطلبات | متجر فكرة" }] }),
  component: CartPage,
});

function CartPage() {
  const app = useApp();
  const { t } = app;
  return (
    <div className="mx-auto max-w-4xl px-4 pt-5">
      <nav
        aria-label={t("content.home")}
        className="flex items-center gap-1.5 text-xs text-muted-foreground"
      >
        <Link to="/" className="hover:text-foreground">
          {t("content.home")}
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden />
        <span className="font-bold text-foreground">{t("cart.title")}</span>
      </nav>

      <div className="mt-2 flex items-end justify-between gap-3">
        <h1 className="text-2xl font-black tracking-tight md:text-3xl">{t("cart.title")}</h1>
        <span className="text-xs font-bold text-muted-foreground">
          {app.cartCount} {t("cart.count")}
        </span>
      </div>

      <div className="mt-4 rounded-3xl border bg-card p-3 sm:p-5">
        <CartContents />
      </div>

      <div className="mt-3 grid gap-1 text-xs text-muted-foreground">
        <p>{t("cart.deliveryNote")}</p>
        <p>{t("store.footerNote")}</p>
      </div>
    </div>
  );
}
