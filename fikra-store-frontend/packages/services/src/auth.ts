import type { ApiUser } from "./api-shared/types.ts";
import { resetAdminSession } from "./api-shared/session.ts";
import { request } from "@fikra/api-client";

export const authApi = {
  login: (email: string, password: string, remember = true) =>
    request<{ success: boolean; user: ApiUser }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password, remember }),
    }),
  register: (email: string, password: string, fullName: string, phone: string, remember = true) =>
    request<{ success: boolean; user: ApiUser }>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password, full_name: fullName, phone, remember }),
    }),
  forgotPassword: (email: string) =>
    request<{ success: boolean; resetUrl?: string }>("/auth/password/forgot", {
      method: "POST",
      body: JSON.stringify({ email }),
    }),
  resetPassword: (token: string, password: string) =>
    request<{ success: boolean }>("/auth/password/reset", {
      method: "POST",
      body: JSON.stringify({ token, password }),
    }),
  changePassword: (currentPassword: string, newPassword: string) =>
    request<{ success: boolean }>("/auth/password/change", {
      method: "POST",
      body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
    }),
  adminChangePassword: (currentPassword: string, newPassword: string) =>
    request<{ success: boolean }>("/auth/admin/password/change", {
      method: "POST",
      body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
    }),
  logout: () => {
    resetAdminSession();
    return request<{ success: boolean }>("/auth/logout", { method: "POST" });
  },
  adminLogout: () => {
    resetAdminSession();
    return request<{ success: boolean }>("/auth/admin/logout", { method: "POST" });
  },
  me: () => request<{ success: boolean; user: ApiUser }>("/auth/me"),
  adminMe: () => request<{ success: boolean; user: ApiUser }>("/auth/admin/me"),
};
