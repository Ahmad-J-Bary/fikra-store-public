import { useApp } from "@/shared/lib/app-state";
import { useAppNavigate } from "@/shared/navigation";
import { Tabs, TabsList, TabsTrigger } from "@/shared/ui/tabs";

export type JoinRequestTab = "merchants" | "marketers";

/** Two tabs that switch the join-requests page through the URL. */
export function JoinRequestTabs({ tab }: { tab: JoinRequestTab }) {
  const { t } = useApp();
  const navigate = useAppNavigate();
  return (
    <Tabs value={tab} onValueChange={(value) => navigate(`/admin/join-requests?tab=${value}`)}>
      <TabsList className="grid h-11 w-full grid-cols-2 rounded-2xl bg-surface-muted p-1 lg:inline-grid lg:h-10 lg:w-auto lg:min-w-52">
        <TabsTrigger value="merchants" className="rounded-xl text-sm font-bold">
          {t("admin.joinTabMerchants")}
        </TabsTrigger>
        <TabsTrigger value="marketers" className="rounded-xl text-sm font-bold">
          {t("admin.navMarketers")}
        </TabsTrigger>
      </TabsList>
    </Tabs>
  );
}
