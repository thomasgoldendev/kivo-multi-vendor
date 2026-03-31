import { api } from "@/lib/axios";
import type { Product, ProductStatus } from "@/types";

export type ProductSummary = {
  id: number;
  name: string;
  description: string;
  price: number;
  displayPrice: number;
  stock: number;
  status: ProductStatus;
  storeId: number;
  subcategoryId: number;
  store: { id: number; name: string } | null;
  tags: { id: number; name: string }[];
};

export const productApi = {
  getAll: () => api.get<ProductSummary[]>("/product").then((r) => r.data),
  getById: (id: number) =>
    api.get<Product>(`/product/${id}`).then((r) => r.data),
  create: (
    data: Pick<
      Product,
      | "name"
      | "price"
      | "displayPrice"
      | "stock"
      | "storeId"
      | "subcategoryId"
      | "description"
    > & { tagIds?: number[] },
  ) => api.post<Product>("/product", data).then((r) => r.data),
  update: (
    id: number,
    data: Partial<
      Pick<
        Product,
        "name" | "price" | "displayPrice" | "stock" | "status" | "description"
      >
    > & { tagIds?: number[] },
  ) => api.patch<Product>(`/product/${id}`, data).then((r) => r.data),
  remove: (id: number) =>
    api.delete<Product>(`/product/${id}`).then((r) => r.data),
};
