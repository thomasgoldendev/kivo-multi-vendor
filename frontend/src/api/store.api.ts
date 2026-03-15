import { api } from "@/lib/axios";
import type { Store } from "@/types";

export const storeApi = {
  getAll: () => api.get<Store[]>("/store").then((r) => r.data),
  getById: (id: number) => api.get<Store>(`/store/${id}`).then((r) => r.data),
  create: (
    data: Pick<Store, "name" | "description" | "logoUrl"> & {
      userId: string;
    },
  ) => api.post<Store>("/store", data).then((r) => r.data),
  update: (
    id: number,
    data: Partial<Pick<Store, "name" | "description" | "logoUrl">>,
  ) => api.patch<Store>(`/store/${id}`, data).then((r) => r.data),
  remove: (id: number) => api.delete<Store>(`/store/${id}`).then((r) => r.data),
};
