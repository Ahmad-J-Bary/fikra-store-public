import { createFileRoute, redirect } from "@tanstack/react-router";
import { AdminPage } from "@/modules/admin/AdminPage";
import { SecuritySettings } from "@/modules/admin/settings/security-settings";
import { SettingsProvider } from "@/modules/admin/settings/settings-provider";
import { SettingsSectionBody } from "@/modules/admin/settings/settings-section-body";
import { isSettingsSection, tabs, type Tab } from "@/modules/admin/settings-shared";
import { useApp } from "@/shared/lib/app-state";

const settingsHub = "/admin/settings";

export const Route = createFileRoute("/admin/settings/$section")({
  beforeLoad: ({ params }) => {
    if (!isSettingsSection(params.section)) {
      throw redirect({ to: settingsHub });
    }
  },
  head: ({ params }) => {
    const tab = tabs.find((item) => item.key === params.section);
    return { meta: [{ title: tab ? `${tab.label} | الإعدادات` : "الإعدادات | إدارة المتجر" }] };
  },
  component: SettingsSectionPage,
});

function SettingsSectionPage() {
  const { section } = Route.useParams();
  const tab = section as Tab;
  const { t } = useApp();
  const labelKey = tabs.find((item) => item.key === tab)?.label ?? "settings.title";

  if (tab === "security") {
    return (
      <AdminPage title={t(labelKey)} fill={false} backHref={settingsHub}>
        <SecuritySettings />
      </AdminPage>
    );
  }

  return (
    <SettingsProvider tab={tab}>
      <AdminPage title={t(labelKey)} fill={tab === "cities"} backHref={settingsHub}>
        <SettingsSectionBody section={tab} />
      </AdminPage>
    </SettingsProvider>
  );
}