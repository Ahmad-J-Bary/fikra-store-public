import type { ActivityEntry } from "@/shared/lib/mock";
import type { NotificationItem, NotificationSummary } from "@/modules/api-shared/types";
import { ensureAdminSession } from "@/modules/api-shared/session";
import { request } from "@/shared/lib/http";

export const notificationsApi = {
  notifications: async (): Promise<{ items: NotificationItem[]; unread: number }> => {
    await ensureAdminSession();
    return request<{ items: NotificationItem[]; unread: number }>("/admin/notifications");
  },
  notificationSummary: async (): Promise<NotificationSummary> => {
    await ensureAdminSession();
    return request<NotificationSummary>("/admin/notifications/summary");
  },

  /** No ids marks every notification read. */
  markNotificationsRead: async (ids?: string[]): Promise<NotificationSummary> => {
    await ensureAdminSession();
    return request<NotificationSummary>("/admin/notifications/read", {
      method: "POST",
      body: JSON.stringify({ ids: ids ?? [] }),
    });
  },
  activity: async (): Promise<ActivityEntry[]> => {
    await ensureAdminSession();
    return request<ActivityEntry[]>("/admin/activity");
  },
  logActivity: async (entry: Omit<ActivityEntry, "id" | "at">): Promise<ActivityEntry> => {
    await ensureAdminSession();
    return request<ActivityEntry>("/admin/activity", {
      method: "POST",
      body: JSON.stringify({
        actor: entry.actor,
        kind: entry.kind,
        action_ar: entry.action.ar,
        action_en: entry.action.ar,
        target_ar: entry.target.ar,
        target_en: entry.target.ar,
      }),
    });
  },

  /** Every phone number the admin gave a customer type. */
};
