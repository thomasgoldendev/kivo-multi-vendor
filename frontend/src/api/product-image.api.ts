import { api } from "@/lib/axios";
import type { ProductImage } from "@/types";

export const productImageApi = {
  getAll: () => api.get<ProductImage[]>("/product-image").then((r) => r.data),
  getById: (id: number) =>
    api.get<ProductImage>(`/product-image/${id}`).then((r) => r.data),
  create: (data: Pick<ProductImage, "url" | "productId">) =>
    api.post<ProductImage>("/product-image", data).then((r) => r.data),
  update: (id: number, data: Pick<ProductImage, "url">) =>
    api.patch<ProductImage>(`/product-image/${id}`, data).then((r) => r.data),
  remove: (id: number) =>
    api.delete<ProductImage>(`/product-image/${id}`).then((r) => r.data),
};
