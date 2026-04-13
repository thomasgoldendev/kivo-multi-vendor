import { api } from "@/lib/axios";
import type { ProductTag, PaginatedResult } from "@/types";

export const productTagApi = {
  getAll: (page = 1, limit = 10, search?: string) =>
    api
      .get<PaginatedResult<ProductTag>>("/product-tag", {
        params: { page, limit, ...(search ? { search } : {}) },
      })
      .then((r) => r.data),
  getById: (id: number) =>
    api.get<ProductTag>(`/product-tag/${id}`).then((r) => r.data),
  create: (data: Pick<ProductTag, "name">) =>
    api.post<ProductTag>("/product-tag", data).then((r) => r.data),
  update: (id: number, data: Pick<ProductTag, "name">) =>
    api.patch<ProductTag>(`/product-tag/${id}`, data).then((r) => r.data),
  remove: (id: number) =>
    api.delete<ProductTag>(`/product-tag/${id}`).then((r) => r.data),
};
