import { api } from "@/lib/axios";
import type { Store, StoreStatus, StoreStatusReason } from "@/types";

export type StoreSummary = {
  id: number;
  name: string;
  description: string;
  logoUrl?: string | null;
  userId: string;
  createdAt: string;
  statusLogs: {
    id: number;
    status: StoreStatus;
    reason?: StoreStatusReason | null;
    title: string;
    description?: string | null;
    isResolved: boolean;
    resolvedAt?: string | null;
    createdAt: string;
    storeId: number;
  }[];
};

export type StoreName = { id: number; name: string };

export const storeApi = {
  getAll: () => api.get<StoreSummary[]>("/store").then((r) => r.data),
  getNames: () =>
    api.get<StoreName[]>("/store/store-names").then((r) => r.data),
  getById: (id: number) => api.get<Store>(`/store/${id}`).then((r) => r.data),
  create: (
    data: Pick<Store, "name" | "description" | "logoUrl"> & {
      userId: string;
    },
  ) => api.post<Store>("/store", data).then((r) => r.data),
  update: (
    id: number,
    data: Partial<
      Pick<Store, "name" | "description" | "logoUrl"> & { userId: string }
    >,
  ) => api.patch<Store>(`/store/${id}`, data).then((r) => r.data),
  remove: (id: number) => api.delete<Store>(`/store/${id}`).then((r) => r.data),
};
