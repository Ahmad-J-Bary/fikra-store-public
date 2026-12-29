import { request } from "@fikra/api-client";
import type { ApiUser } from "./types.ts";

let adminSession: Promise<void> | null = null;

async function openAdminSession() {
  const me = await request<{ success: boolean; user: ApiUser }>("/auth/admin/me");
  if (me.user.role !== "admin") {
    throw new Error("Admin session required");
  }
}

/**
 * Admin API calls need a real session cookie from the login form.
 * Do not sign in with a built-in password: that locks the live login rate limit.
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
