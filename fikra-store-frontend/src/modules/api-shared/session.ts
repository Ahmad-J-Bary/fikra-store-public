import { DEMO_ADMIN } from "@/shared/lib/store-config";
import { request } from "@/shared/lib/http";
import type { ApiUser } from "./types";

let adminSession: Promise<void> | null = null;

async function openAdminSession() {
  try {
    const me = await request<{ success: boolean; user: ApiUser }>("/auth/me");
    if (me.user.role === "admin") return;
  } catch {
    /* no session cookie yet */
  }
  await request<{ success: boolean; user: ApiUser }>("/auth/login", {
    method: "POST",
    body: JSON.stringify(DEMO_ADMIN),
  });
}

/**
 * The admin area can be opened from the demo role switch without a login form.
 * The media endpoints need a real session, so open one with the seed admin.
 */
export function ensureAdminSession(): Promise<void> {
  if (!adminSession) {
    adminSession = openAdminSession().catch((error: unknown) => {
      adminSession = null;
      throw error;
    });
  }
  return adminSession;
}


/** Clear the cached admin session, e.g. after logout. */
export function resetAdminSession() {
  adminSession = null;
}
