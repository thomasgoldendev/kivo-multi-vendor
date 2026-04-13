import { api } from "@/lib/axios";
import type { SubCategory, PaginatedResult } from "@/types";

export type SubCategorySummary = {
  id: number;
  name: string;
  categoryId: number;
  createdAt: string;
  category: { id: number; name: string };
};

export const subCategoryApi = {
  getAll: (page = 1, limit = 10, search?: string) =>
    api
      .get<PaginatedResult<SubCategorySummary>>("/sub-category", {
        params: { page, limit, ...(search ? { search } : {}) },
      })
      .then((r) => r.data),
  getById: (id: number) =>
    api.get<SubCategory>(`/sub-category/${id}`).then((r) => r.data),
  create: (data: Pick<SubCategory, "name" | "categoryId">) =>
    api.post<SubCategory>("/sub-category", data).then((r) => r.data),
  update: (
    id: number,
    data: Partial<Pick<SubCategory, "name" | "categoryId">>,
  ) => api.patch<SubCategory>(`/sub-category/${id}`, data).then((r) => r.data),
  remove: (id: number) =>
    api.delete<SubCategory>(`/sub-category/${id}`).then((r) => r.data),
};
