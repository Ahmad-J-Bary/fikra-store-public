import { createFileRoute } from "@tanstack/react-router";
import {
  JoinRequestTabs,
  type JoinRequestTab,
} from "@/modules/admin/join-requests/join-request-tabs";
import { MarketersScreen } from "@/modules/admin/join-requests/marketers-screen";
import { MerchantsScreen } from "@/modules/admin/join-requests/merchants-screen";

type JoinRequestsSearch = {
  tab: JoinRequestTab;
  application?: string;
  marketer?: string;
};

export const Route = createFileRoute("/admin/join-requests")({
  validateSearch: (search: Record<string, unknown>): JoinRequestsSearch => {
    const tab: JoinRequestTab = search["tab"] === "marketers" ? "marketers" : "merchants";
    const application = search["application"];
    const marketer = search["marketer"];
    return {
      tab,
      ...(typeof application === "string" && application ? { application } : {}),
      ...(typeof marketer === "string" && marketer ? { marketer } : {}),
    };
  },
  head: () => ({ meta: [{ title: "طلبات الانضمام | إدارة المتجر" }] }),
  component: JoinRequestsPage,
});

function JoinRequestsPage() {
  const { tab } = Route.useSearch();
  const tabs = <JoinRequestTabs tab={tab} />;
  return tab === "marketers" ? <MarketersScreen tabs={tabs} /> : <MerchantsScreen tabs={tabs} />;
}
