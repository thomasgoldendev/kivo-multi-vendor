import { api } from "@/lib/axios";
import type { ProductTag } from "@/types";

export const productTagApi = {
  getAll: () => api.get<ProductTag[]>("/product-tag").then((r) => r.data),
  getById: (id: number) =>
    api.get<ProductTag>(`/product-tag/${id}`).then((r) => r.data),
  create: (data: Pick<ProductTag, "name" | "productId">) =>
    api.post<ProductTag>("/product-tag", data).then((r) => r.data),
  update: (id: number, data: Pick<ProductTag, "name">) =>
    api.patch<ProductTag>(`/product-tag/${id}`, data).then((r) => r.data),
  remove: (id: number) =>
    api.delete<ProductTag>(`/product-tag/${id}`).then((r) => r.data),
};
