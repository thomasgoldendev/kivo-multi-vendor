import { api } from "@/lib/axios";
import type { User, PaginatedResult } from "@/types";

export type UserEmail = { id: string; name: string; email: string };
export type UserDisplay = {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: string;
  emailVerified: boolean;
};

export const userApi = {
  getAll: () => api.get<User[]>("/user").then((r) => r.data),
  getDisplay: (page = 1, limit = 10) =>
    api
      .get<PaginatedResult<UserDisplay>>("/user/display", {
        params: { page, limit },
      })
      .then((r) => r.data),
  getWithEmails: () =>
    api.get<UserEmail[]>("/user/users-with-emails").then((r) => r.data),
  getById: (id: string) => api.get<User>(`/user/${id}`).then((r) => r.data),
  update: (
    id: string,
    data: Partial<Pick<User, "name" | "phone" | "image" | "role">>,
  ) => api.patch<User>(`/user/${id}`, data).then((r) => r.data),
  remove: (id: string) => api.delete<User>(`/user/${id}`).then((r) => r.data),
};
