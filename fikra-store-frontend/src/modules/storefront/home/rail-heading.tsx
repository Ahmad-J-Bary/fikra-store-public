import { AppLink } from "@/shared/navigation";
import { ArrowLeft } from "lucide-react";
import { useApp } from "@/shared/lib/app-state";

export function RailHeading({
  title,
  search,
  to = "/shop",
}: {
  title: string;
  search: Record<string, string | boolean>;
  to?: "/shop" | "/categories";
}) {
  const { t } = useApp();
  const linkClass =
    "inline-flex shrink-0 items-center gap-1 text-xs font-bold text-muted-foreground hover:text-foreground";
  const shopQuery = new URLSearchParams(
    Object.entries(search).map(([key, value]) => [key, String(value)]),
  ).toString();
  const shopHref = shopQuery ? `/shop?${shopQuery}` : "/shop";
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <h2 className="text-xl font-black tracking-tight md:text-2xl">{title}</h2>
      {to === "/categories" ? (
        <AppLink href="/categories" className={linkClass}>
          {t("common.viewAll")}
          <ArrowLeft className="size-4" aria-hidden />
        </AppLink>
      ) : (
        <AppLink href={shopHref} className={linkClass}>
          {t("common.viewAll")}
          <ArrowLeft className="size-4" aria-hidden />
        </AppLink>
      )}
    </div>
  );
}

