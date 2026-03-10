import { api } from "@/lib/axios";
import type { StoreStatusLog, StoreStatus } from "@/types";

export const storeStatusLogApi = {
  getAll: () =>
    api.get<StoreStatusLog[]>("/store-status-log").then((r) => r.data),
  getById: (id: number) =>
    api.get<StoreStatusLog>(`/store-status-log/${id}`).then((r) => r.data),
  create: (
    data: Pick<
      StoreStatusLog,
      "title" | "storeId" | "description" | "reason"
    > & {
      status: StoreStatus;
    },
  ) => api.post<StoreStatusLog>("/store-status-log", data).then((r) => r.data),
  resolve: (id: number) =>
    api
      .patch<StoreStatusLog>(`/store-status-log/${id}`, { isResolved: true })
      .then((r) => r.data),
  remove: (id: number) =>
    api.delete<StoreStatusLog>(`/store-status-log/${id}`).then((r) => r.data),
};
