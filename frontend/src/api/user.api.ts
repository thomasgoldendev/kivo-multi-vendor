import { api } from "@/lib/axios";
import type { User, UserRole, PaginatedResult } from "@/types";

export type UserEmail = { id: string; name: string; email: string };

/** The authenticated user's own profile, as returned by `GET /user/me`. */
export type MyProfile = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  phone: string | null;
  image: string | null;
  role: UserRole;
  isPremium: boolean;
  premiumExpiresAt: string | null;
  createdAt: string;
};
export type UserDisplay = {
  id: string;
  name: string;
  email: string;
  role: string;
  phone?: string | null;
  image?: string | null;
  isPremium: boolean;
  isBanned: boolean;
  createdAt: string;
  emailVerified: boolean;
};

export const userApi = {
  getAll: () => api.get<User[]>("/user").then((r) => r.data),
  getDisplay: (page = 1, limit = 10, search?: string) =>
    api
      .get<PaginatedResult<UserDisplay>>("/user/display", {
        params: { page, limit, ...(search ? { search } : {}) },
      })
      .then((r) => r.data),
  getWithEmails: () =>
    api.get<UserEmail[]>("/user/users-with-emails").then((r) => r.data),
  getById: (id: string) => api.get<User>(`/user/${id}`).then((r) => r.data),
  update: (
    id: string,
    data: Partial<
      Pick<User, "name" | "phone" | "image" | "role" | "isPremium">
    >,
  ) => api.patch<User>(`/user/${id}`, data).then((r) => r.data),
  remove: (id: string) => api.delete<User>(`/user/${id}`).then((r) => r.data),
  ban: (id: string) => api.patch<User>(`/user/${id}/ban`).then((r) => r.data),
  unban: (id: string) =>
    api.patch<User>(`/user/${id}/unban`).then((r) => r.data),
  create: (data: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    role?: string;
    isPremium?: boolean;
  }) => api.post<User>("/user", data).then((r) => r.data),
  uploadAvatar: (id: string, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return api
      .post(`/user/${id}/avatar`, form, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data);
  },
  // ── Self-service profile (the authenticated user's own account) ──
  getMe: () => api.get<MyProfile>("/user/me").then((r) => r.data),
  updateMe: (data: { name?: string; phone?: string }) =>
    api.patch<MyProfile>("/user/me", data).then((r) => r.data),
  uploadMyAvatar: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return api
      .post<MyProfile>("/user/me/avatar", form, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data);
  },
  createPremiumCheckout: () =>
    api
      .post<{ url: string }>("/payments/premium/checkout")
      .then((r) => r.data),
  openBillingPortal: () =>
    api.post<{ url: string }>("/payments/premium/portal").then((r) => r.data),
  getPremiumStatus: () =>
    api
      .get<{
        isPremium: boolean;
        premiumExpiresAt: string | null;
        cancelAtPeriodEnd: boolean;
        manageable: boolean;
      }>("/user/premium-status")
      .then((r) => r.data),
};
