import { api } from "@/lib/axios";
import type { Product } from "@/types";

export const productApi = {
  getAll: () => api.get<Product[]>("/product").then((r) => r.data),
  getById: (id: number) =>
    api.get<Product>(`/product/${id}`).then((r) => r.data),
  create: (
    data: Pick<
      Product,
      "name" | "price" | "storeId" | "subCategoryId" | "description"
    >,
  ) => api.post<Product>("/product", data).then((r) => r.data),
  update: (
    id: number,
    data: Partial<Pick<Product, "name" | "price" | "description">>,
  ) => api.patch<Product>(`/product/${id}`, data).then((r) => r.data),
  remove: (id: number) =>
    api.delete<Product>(`/product/${id}`).then((r) => r.data),
};
