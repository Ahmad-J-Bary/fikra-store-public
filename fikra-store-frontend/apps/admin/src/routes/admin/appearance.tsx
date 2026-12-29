import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useApp } from "@/shared/lib/app-state";
import { AdminShell } from "@/modules/admin/AdminShell";
import { AppearanceContent } from "@/modules/admin/appearance-content";

export { AppearanceContent };

export const Route = createFileRoute("/admin/appearance")({
  beforeLoad: () => {
    throw redirect({ to: "/admin/settings/$section", params: { section: "appearance" } });
  },
  head: () => ({ meta: [{ title: "المظهر | إدارة المتجر" }] }),
  component: AppearancePage,
});

function AppearancePage() {
  const app = useApp();
  const { t } = app;
  return (
    <AdminShell
      title={t("appearance.title")}
      wide
      breadcrumb={
        <nav
          aria-label={t("admin.area")}
          className="flex items-center gap-1 text-xs text-muted-foreground"
        >
          <Link to="/admin" className="hover:text-foreground">
            {t("admin.navHome")}
          </Link>
          <span aria-hidden>›</span>
          <span className="font-bold text-foreground">{t("appearance.title")}</span>
        </nav>
      }
    >
      <AppearanceContent />
    </AdminShell>
  );
}
