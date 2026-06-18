import { api } from "@/lib/axios";
import type { Category, PaginatedResult } from "@/types";

export type CategorySummary = Pick<Category, "id" | "name" | "createdAt">;
export type CategoryName = Pick<Category, "id" | "name">;
export type CategoryWithSubs = {
  id: number;
  name: string;
  subcategories: { id: number; name: string }[];
};

export const categoryApi = {
  getAll: (page = 1, limit = 10, search?: string) =>
    api
      .get<PaginatedResult<CategorySummary>>("/category", {
        params: { page, limit, ...(search ? { search } : {}) },
      })
      .then((r) => r.data),
  getNames: () =>
    api.get<CategoryName[]>("/category/category-names").then((r) => r.data),
  getNamesAndSubcategories: () =>
    api
      .get<
        CategoryWithSubs[]
      >("/category/category-names-and-subcategories-names")
      .then((r) => r.data),
  getById: (id: number) =>
    api.get<Category>(`/category/${id}`).then((r) => r.data),
  create: (data: Pick<Category, "name">) =>
    api.post<Category>("/category", data).then((r) => r.data),
  update: (id: number, data: Pick<Category, "name">) =>
    api.patch<Category>(`/category/${id}`, data).then((r) => r.data),
  remove: (id: number) =>
    api.delete<Category>(`/category/${id}`).then((r) => r.data),
};
