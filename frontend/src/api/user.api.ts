import { api } from "@/lib/axios";
import type { User } from "@/types";

export const userApi = {
  getAll: () => api.get<User[]>("/user").then((r) => r.data),
  getById: (id: string) => api.get<User>(`/user/${id}`).then((r) => r.data),
  update: (
    id: string,
    data: Partial<Pick<User, "name" | "phone" | "image" | "role">>,
  ) => api.patch<User>(`/user/${id}`, data).then((r) => r.data),
  remove: (id: string) => api.delete<User>(`/user/${id}`).then((r) => r.data),
};
