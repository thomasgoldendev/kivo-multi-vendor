import { api } from "@/lib/axios";
import type { Order, OrderStatus, PaginatedResult } from "@/types";

export const orderApi = {
  getAll: (page = 1, limit = 10, search?: string) =>
    api
      .get<PaginatedResult<Order>>("/order", {
        params: { page, limit, ...(search ? { search } : {}) },
      })
      .then((r) => r.data),
  getDashboard: (page = 1, limit = 10, search?: string) =>
    api
      .get<PaginatedResult<Order>>("/order/dashboard", {
        params: { page, limit, ...(search ? { search } : {}) },
      })
      .then((r) => r.data),
  getMy: (page = 1, limit = 5) =>
    api
      .get<PaginatedResult<Order>>("/order/my", { params: { page, limit } })
      .then((r) => r.data),
  getById: (id: number) => api.get<Order>(`/order/${id}`).then((r) => r.data),
  create: (
    data: Pick<
      Order,
      | "city"
      | "state"
      | "country"
      | "zipCode"
      | "streetAddress"
      | "storeId"
      | "totalAmount"
      | "notes"
      | "userId"
    >,
  ) => api.post<Order>("/order", data).then((r) => r.data),
  updateStatus: (id: number, status: OrderStatus) =>
    api.patch<Order>(`/order/${id}`, { status }).then((r) => r.data),
  remove: (id: number) => api.delete<Order>(`/order/${id}`).then((r) => r.data),
};
