import { api } from "@/lib/axios";
import type {
  StoreStatusLog,
  StoreStatus,
  StoreStatusReason,
  PaginatedResult,
} from "@/types";

export const storeStatusLogApi = {
  getAll: (page = 1, limit = 10, search?: string) =>
    api
      .get<PaginatedResult<StoreStatusLog>>("/store-status-log", {
        params: { page, limit, ...(search ? { search } : {}) },
      })
      .then((r) => r.data),
  getDashboard: (page = 1, limit = 10, search?: string) =>
    api
      .get<PaginatedResult<StoreStatusLog>>("/store-status-log/dashboard", {
        params: { page, limit, ...(search ? { search } : {}) },
      })
      .then((r) => r.data),
  getById: (id: number) =>
    api.get<StoreStatusLog>(`/store-status-log/${id}`).then((r) => r.data),
  create: (
    data: Pick<StoreStatusLog, "title" | "storeId" | "description"> & {
      status: StoreStatus;
      reason?: StoreStatusReason;
    },
  ) => api.post<StoreStatusLog>("/store-status-log", data).then((r) => r.data),
  update: (
    id: number,
    data: Partial<
      Pick<StoreStatusLog, "title" | "storeId" | "description" | "isResolved">
    > & {
      status?: StoreStatus;
      reason?: StoreStatusReason;
    },
  ) =>
    api
      .patch<StoreStatusLog>(`/store-status-log/${id}`, data)
      .then((r) => r.data),
  remove: (id: number) =>
    api.delete<StoreStatusLog>(`/store-status-log/${id}`).then((r) => r.data),
};
