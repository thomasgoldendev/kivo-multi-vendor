import { api } from "@/lib/axios";
import type { Category } from "@/types";

export type CategorySummary = Pick<Category, "id" | "name" | "createdAt">;

export const categoryApi = {
  getAll: () => api.get<CategorySummary[]>("/category").then((r) => r.data),
  getById: (id: number) =>
    api.get<Category>(`/category/${id}`).then((r) => r.data),
  create: (data: Pick<Category, "name">) =>
    api.post<Category>("/category", data).then((r) => r.data),
  update: (id: number, data: Pick<Category, "name">) =>
    api.patch<Category>(`/category/${id}`, data).then((r) => r.data),
  remove: (id: number) =>
    api.delete<Category>(`/category/${id}`).then((r) => r.data),
};
