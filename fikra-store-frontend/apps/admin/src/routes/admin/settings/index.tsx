import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { AdminPage } from "@/modules/admin/AdminPage";
import { tabs } from "@/modules/admin/settings-shared";
import { useApp } from "@/shared/lib/app-state";

export const Route = createFileRoute("/admin/settings/")({
  head: () => ({ meta: [{ title: "الإعدادات | إدارة المتجر" }] }),
  component: SettingsIndexPage,
});

function SettingsIndexPage() {
  const { t } = useApp();
  return (
    <AdminPage title={t("settings.title")} fill={false}>
      <nav aria-label={t("settings.title")} className="grid gap-2">
        {tabs.map((item) => (
          <Link
            key={item.key}
            to="/admin/settings/$section"
            params={{ section: item.key }}
            className="flex min-h-12 items-center gap-2 rounded-2xl border bg-card px-4 text-sm font-bold transition hover:bg-muted"
          >
            {t(item.label)}
            <ChevronLeft className="ms-auto size-4 text-muted-foreground rtl:rotate-180" aria-hidden />
          </Link>
        ))}
      </nav>
    </AdminPage>
  );
}