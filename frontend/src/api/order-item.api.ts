import { api } from "@/lib/axios";
import type { OrderItem } from "@/types";

export const orderItemApi = {
  getAll: () => api.get<OrderItem[]>("/order-items").then((r) => r.data),
  getById: (id: number) =>
    api.get<OrderItem>(`/order-items/${id}`).then((r) => r.data),
  create: (
    data: Pick<
      OrderItem,
      "quantity" | "unitPrice" | "subtotal" | "orderId" | "productId"
    >,
  ) => api.post<OrderItem>("/order-items", data).then((r) => r.data),
  update: (
    id: number,
    data: Partial<Pick<OrderItem, "quantity" | "unitPrice" | "subtotal">>,
  ) => api.patch<OrderItem>(`/order-items/${id}`, data).then((r) => r.data),
  remove: (id: number) =>
    api.delete<OrderItem>(`/order-items/${id}`).then((r) => r.data),
};
