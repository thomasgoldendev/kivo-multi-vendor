import { api } from "@/lib/axios";
import type { Order, OrderStatus, PaginatedResult } from "@/types";

/** A line the customer wants to buy. Pricing is resolved server-side. */
export interface CreateOrderItemInput {
  productId: number;
  quantity: number;
}

/**
 * Checkout payload. The customer is taken from the session and the total,
 * store, and per-item prices are computed by the backend — the client only
 * sends a shipping address and what it wants to buy.
 */
export interface CreateOrderInput {
  city: string;
  state: string;
  country: string;
  zipCode: string;
  streetAddress: string;
  notes?: string;
  items: CreateOrderItemInput[];
}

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
  create: (data: CreateOrderInput) =>
    api.post<Order>("/order", data).then((r) => r.data),
  updateStatus: (id: number, status: OrderStatus) =>
    api.patch<Order>(`/order/${id}`, { status }).then((r) => r.data),
  remove: (id: number) => api.delete<Order>(`/order/${id}`).then((r) => r.data),
};
