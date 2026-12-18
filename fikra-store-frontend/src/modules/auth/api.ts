import type { ApiUser } from "@/modules/api-shared/types";
import { resetAdminSession } from "@/modules/api-shared/session";
import { request } from "@/shared/lib/http";

export const authApi = {
  login: (email: string, password: string) =>
    request<{ success: boolean; user: ApiUser }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  register: (email: string, password: string, fullName: string, phone?: string) =>
    request<{ success: boolean; user: ApiUser }>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password, full_name: fullName, phone }),
    }),
  logout: () => {
    resetAdminSession();
    return request<{ success: boolean }>("/auth/logout", { method: "POST" });
  },
  me: () => request<{ success: boolean; user: ApiUser }>("/auth/me"),
};
