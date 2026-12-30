import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useApp } from "@/shared/lib/app-state";
import { AdminShell } from "@/modules/admin/AdminShell";
import { BannersContent } from "@/modules/admin/banners-content";

export { BannersContent };

export const Route = createFileRoute("/admin/banners")({
  beforeLoad: () => {
    throw redirect({ to: "/admin/settings/$section", params: { section: "banners" } });
  },
  head: () => ({ meta: [{ title: "البانرات والأقسام | إدارة المتجر" }] }),
  component: BannersPage,
});

function BannersPage() {
  const app = useApp();
  const { t } = app;
  return (
    <AdminShell
      title={t("banners.title")}
      description={t("banners.body")}
      breadcrumb={
        <nav
          aria-label={t("admin.area")}
          className="flex items-center gap-1 text-xs text-muted-foreground"
        >
          <Link to="/admin" className="hover:text-foreground">
            {t("admin.navHome")}
          </Link>
          <span aria-hidden>›</span>
          <span className="font-bold text-foreground">{t("banners.title")}</span>
        </nav>
      }
      navCollapsed={false}
    >
      <BannersContent />
    </AdminShell>
  );
}
