import { useQuery } from "@tanstack/react-query";
import { api } from "@/shared/lib/api";
import { useApp } from "@/shared/lib/app-state";

/** Counts for the admin navigation badges: new orders and pending join requests. */
export function useAdminNavBadges() {
  const app = useApp();
  const newOrders = app.orders.filter((order) => order.status === "new").length;
  const pendingMerchants = app.merchantApplications.filter(
    (application) => application.status === "pending",
  ).length;
  const { data: pendingMarketers = 0 } = useQuery({
    queryKey: ["admin", "marketers-pending"],
    queryFn: async () =>
      (await api.adminMarketers()).filter((row) => row.status === "pending").length,
    staleTime: 60_000,
    retry: false,
    enabled: app.role === "admin",
  });
  return { newOrders, pendingJoin: pendingMerchants + pendingMarketers };
}
