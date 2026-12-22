import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import type { MerchantApplication } from "@/shared/lib/api";
import { useAdminPref } from "@/shared/lib/admin-prefs";
import { useApp } from "@/shared/lib/app-state";
import { AdminPage } from "@/modules/admin/AdminPage";
import { FilterRow, FilterSelect } from "@/shared/ui/filter-select";
import { SelectItem } from "@/shared/ui/select";
import { ApplicationPanel } from "@/modules/admin/customers/application-panel";
import { ApplicationsTable } from "@/modules/admin/customers/applications-table";
import { RejectApplicationDialog } from "@/modules/admin/customers/reject-application-dialog";
import { RecordWorkspace } from "@/modules/admin/record-workspace";

const APPLICATION_STATUSES: MerchantApplication["status"][] = ["pending", "approved", "rejected"];

export const Route = createFileRoute("/admin/merchants/")({
  validateSearch: (search: Record<string, unknown>): { application?: string } => {
    const application = search["application"];
    return typeof application === "string" && application ? { application } : {};
  },
  head: () => ({ meta: [{ title: "طلبات التجار | إدارة المتجر" }] }),
  component: MerchantsPage,
});

function statusLabel(t: (key: string) => string, status: MerchantApplication["status"]) {
  if (status === "approved") return t("customers.applicationApproved");
  if (status === "rejected") return t("customers.applicationRejected");
  return t("customers.applicationPending");
}

function MerchantsPage() {
  const app = useApp();
  const { t } = app;
  const { application: selectedApplication } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [q, setQ] = useState("");
  const [status, setStatus] = useAdminPref<MerchantApplication["status"] | "all">(
    "merchants.status",
    "all",
  );
  const [rejectTarget, setRejectTarget] = useState<MerchantApplication | null>(null);

  const applications = app.merchantApplications;
  const filtered = applications
    .filter((application) => (status === "all" ? true : application.status === status))
    .filter((application) => {
      if (!q.trim()) return true;
      const needle = q.trim().toLowerCase();
      return (
        application.fullName.toLowerCase().includes(needle) ||
        application.phone.includes(needle) ||
        application.storeName.toLowerCase().includes(needle)
      );
    });

  const application = applications.find((item) => item.id === selectedApplication) ?? null;
  const panelOpen = Boolean(application);

  const openApplication = (id: string) => {
    void navigate({ to: "/admin/merchants", search: { application: id } });
  };
  const closePanel = () => {
    void navigate({ to: "/admin/merchants", search: {} });
  };

  return (
    <AdminPage
      title={t("admin.navMerchants")}
      navCollapsed={panelOpen}
      search={{ value: q, onChange: setQ, placeholder: t("customers.applicationsSearch") }}
      toolbar={
        <FilterRow>
          <FilterSelect
            value={status === "all" ? "" : status}
            onValueChange={(value) =>
              setStatus((value || "all") as MerchantApplication["status"] | "all")
            }
            placeholder={t("common.status")}
            label={status === "all" ? t("common.status") : statusLabel(t, status)}
          >
            <SelectItem value="all">{t("customers.applicationStatusAll")}</SelectItem>
            {APPLICATION_STATUSES.map((value) => (
              <SelectItem key={value} value={value}>
                {statusLabel(t, value)}
              </SelectItem>
            ))}
          </FilterSelect>
        </FilterRow>
      }
    >
      <RecordWorkspace
        open={panelOpen}
        isRtl={app.isRtl}
        panel={
          application ? (
            <ApplicationPanel
              key={application.id}
              application={application}
              onClose={closePanel}
              onReject={setRejectTarget}
            />
          ) : null
        }
      >
        <ApplicationsTable
          applications={applications}
          date={app.date}
          filtered={filtered}
          onOpen={openApplication}
          selectedId={selectedApplication}
          t={t}
        />
      </RecordWorkspace>

      <RejectApplicationDialog
        app={app}
        rejectTarget={rejectTarget}
        setRejectTarget={setRejectTarget}
        t={t}
      />
    </AdminPage>
  );
}
