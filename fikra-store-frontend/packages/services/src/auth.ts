import type { ApiUser } from "./api-shared/types.ts";
import { resetAdminSession } from "./api-shared/session.ts";
import { request } from "@fikra/lib";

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
