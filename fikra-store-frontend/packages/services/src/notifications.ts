import type { NotificationItem, NotificationSummary } from "./api-shared/types.ts";
import { ensureAdminSession } from "./api-shared/session.ts";
import { request } from "@fikra/api-client";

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

  /** Every phone number the admin gave a customer type. */
};
