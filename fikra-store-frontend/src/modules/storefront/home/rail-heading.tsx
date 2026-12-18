import { Link } from "@tanstack/react-router";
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
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <h2 className="text-xl font-black tracking-tight md:text-2xl">{title}</h2>
      {to === "/categories" ? (
        <Link to="/categories" className={linkClass}>
          {t("common.viewAll")}
          <ArrowLeft className="size-4" aria-hidden />
        </Link>
      ) : (
        <Link to="/shop" search={search} className={linkClass}>
          {t("common.viewAll")}
          <ArrowLeft className="size-4" aria-hidden />
        </Link>
      )}
    </div>
  );
}

